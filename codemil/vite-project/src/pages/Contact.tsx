import { useState } from "react"
import { Mail, User, MessageSquare, Send, ChevronDown, Building2, Phone } from "lucide-react"
import { auth } from "../firebaseConfig"
import type { User as FirebaseUser } from "firebase/auth"

const CONTACT_TYPES = [
  { value: "bug",              label: "バグ報告" },
  { value: "feature",          label: "機能要望/改善要望" },
  { value: "question",         label: "使用方法についての質問" },
  { value: "account",          label: "アカウント/ログインの質問" },
  { value: "feedback",         label: "フィードバック" },
  { value: "teacher_account",  label: "教員アカウント発行申請" },
  { value: "other",            label: "その他" },
] as const
type ContactType = (typeof CONTACT_TYPES)[number]["value"]

/* ───────── 電話番号ユーティリティ ───────── */

// 数字だけ取り出す
function onlyDigits(value: string | null | undefined): string {
  if (!value) return ""
  return value.replace(/\D/g, "")
}

// 表示用：ハイフン付与
function formatPhone(digits: string): string {
  if (!digits) return ""

  // 11桁
  if (digits.length === 11) {
    if (/^(070|080|090|050)/.test(digits)) {
      // 携帯 & 050: 3-4-4
      return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
    }
    if (/^0800/.test(digits)) {
      // 0800: 4-3-4
      return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`
    }
    // その他 11桁
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
  }

  // 10桁
  if (digits.length === 10) {
    if (/^0120/.test(digits)) {
      // 0120: 4-3-3
      return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`
    }
    // その他 10桁（3-3-4）
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  }

  // それ以外はそのまま
  return digits
}

// プレフィックスから最大桁数
function getPhoneMaxLen(digits: string): number {
  let maxLen = 11
  if (/^(070|080|090|050|0800)/.test(digits)) {
    maxLen = 11
  } else if (/^0120/.test(digits)) {
    maxLen = 10
  } else if (/^0/.test(digits)) {
    maxLen = 10
  }
  return maxLen
}

// 教員申請用: 必須 + プレフィックスルール
function validateTeacherPhoneDigits(digits: string): string {
  if (!digits) {
    return "電話番号は必須です"
  }

  if (digits.length !== 10 && digits.length !== 11) {
    return "電話番号は10桁または11桁で入力してください。"
  }

  // 11桁: 携帯(070/080/090)、050、0800
  if (digits.length === 11) {
    if (/^(070|080|090|050|0800)/.test(digits)) {
      return ""
    }
    return "11桁の番号は 070 / 080 / 090 / 050 / 0800 で始まる場合のみ登録できます。"
  }

  // 10桁
  if (digits.length === 10) {
    if (/^0120/.test(digits)) {
      return ""
    }
    if (/^(070|080|090|050|0800)/.test(digits)) {
      return "携帯番号・050番号および0800番号は11桁で入力してください。"
    }
    if (/^0/.test(digits)) {
      // その他0始まり → 固定電話OK
      return ""
    }
    return "10桁の番号は 0120 または市外局番で始まる番号のみ登録できます。"
  }

  return "不正な電話番号です。"
}

const removeZenkaku = (value: string): string =>
  value.replace(/[^\x00-\x7F]/g, "")

/* ─────────────────────────────────────── */

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    nameKana: "",
    email: "",
    contactType: "" as ContactType | "",
    message: "",
    real_name: "",
    phone: "",
    org_name: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [phoneError, setPhoneError] = useState("")

  const isTeacherReq = formData.contactType === "teacher_account"

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target

    setFormData(prev => {
      const next = { ...prev }

      if (name === "phone") {
        let digits = onlyDigits(value)
        const maxLen = getPhoneMaxLen(digits)
        if (digits.length > maxLen) {
          digits = digits.slice(0, maxLen)
        }
        next.phone = digits

        if (prev.contactType === "teacher_account") {
          setPhoneError(validateTeacherPhoneDigits(digits))
        } else {
          setPhoneError("")
        }
      } else if (name === "contactType") {
        const ct = value as ContactType | ""
        next.contactType = ct
        if (ct === "teacher_account") {
          setPhoneError(validateTeacherPhoneDigits(prev.phone))
        } else {
          setPhoneError("")
        }
      } else {
        if (name === "email") {
          ;(next as any)[name] = removeZenkaku(value)
        } else {
          ;(next as any)[name] = value
        }
      }

      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.contactType) {
      alert("問い合わせ種別を選択してください")
      return
    }

    const teacherReq = formData.contactType === "teacher_account"

    if (teacherReq) {
      const err = validateTeacherPhoneDigits(formData.phone)
      if (err) {
        setPhoneError(err)
        alert(err)
        return
      }
      if (!formData.real_name || !formData.org_name) {
        alert("教員アカウント発行申請では氏名・電話番号・所属先は必須です")
        return
      }
    }

    const user: FirebaseUser | null = auth.currentUser
    if (!user) {
      alert("ログインしてください")
      return
    }

    setIsSubmitting(true)
    try {
      const token = await user.getIdToken()

      {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name,
            nameKana: formData.nameKana,
            email: formData.email,
            contactType: formData.contactType,
            message: formData.message,
            real_name: formData.real_name,
            phone: formData.phone,
            org_name: formData.org_name,
          }),
        })
        if (!res.ok) throw new Error(await res.text())
      }

      if (teacherReq) {
        const res2 = await fetch("/api/teachers", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({
            org_name: formData.org_name,
          }),
        })
        if (!res2.ok) throw new Error(await res2.text())
      }

      alert(teacherReq ? "教員アカウント申請を送信しました" : "送信が完了しました")

      setFormData({
        name: "",
        nameKana: "",
        email: "",
        contactType: "",
        message: "",
        real_name: "",
        phone: "",
        org_name: "",
      })
      setPhoneError("")
    } catch (err) {
      console.error(err)
      alert("送信に失敗しました。ログイン状態をご確認ください。")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-2">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-6">
            <Mail className="w-8 h-8 text-blue-600" />
          </div>
          <h1
            className="text-4xl font-light text-gray-800 mb-4"
            style={{ fontFamily: '"Yu Gothic", "Meiryo", sans-serif' }}
          >
            お問い合わせ
          </h1>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-8 md:p-12">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* お名前 */}
              <div className="space-y-3">
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <User className="w-4 h-4 mr-2 text-gray-500" />
                  お名前<span className="text-red-500 ml-1">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
                  placeholder="山田太郎"
                />
              </div>

              {/* メールアドレス */}
              <div className="space-y-3">
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <Mail className="w-4 h-4 mr-2 text-gray-500" />
                  メールアドレス<span className="text-red-500 ml-1">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
                  placeholder="example@email.com"
                />
              </div>

              {/* 種別 */}
              <div className="space-y-3">
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <ChevronDown className="w-4 h-4 mr-2 text-gray-500" />
                  問い合わせ種別<span className="text-red-500 ml-1">*</span>
                </label>
                <select
                  name="contactType"
                  value={formData.contactType}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white text-gray-800"
                >
                  <option value="">選択してください</option>
                  {CONTACT_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              {isTeacherReq && (
                <>
                  {/* 本名 */}
                  <div className="space-y-3">
                    <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                      <User className="w-4 h-4 mr-2 text-gray-500" />
                      本名（申請者）<span className="text-red-500 ml-1">*</span>
                    </label>
                    <input
                      type="text"
                      name="real_name"
                      value={formData.real_name}
                      onChange={handleChange}
                      required={isTeacherReq}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
                      placeholder="山田太郎"
                    />
                  </div>

                  {/* 電話番号 */}
                  <div className="space-y-3">
                    <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                      <Phone className="w-4 h-4 mr-2 text-gray-500" />
                      電話番号<span className="text-red-500 ml-1">*</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formatPhone(formData.phone)}
                      onChange={handleChange}
                      required={isTeacherReq}
                      inputMode="numeric"
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
                      placeholder="090-1234-5678"
                    />
                    {phoneError && (
                      <p className="text-sm text-red-500">{phoneError}</p>
                    )}
                  </div>

                  {/* 所属先 */}
                  <div className="space-y-3">
                    <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                      <Building2 className="w-4 h-4 mr-2 text-gray-500" />
                      所属先<span className="text-red-500 ml-1">*</span>
                    </label>
                    <input
                      type="text"
                      name="org_name"
                      value={formData.org_name}
                      onChange={handleChange}
                      required={isTeacherReq}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
                      placeholder="○○中学校 など"
                    />
                  </div>
                </>
              )}

              {/* メッセージ */}
              <div className="space-y-3">
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <MessageSquare className="w-4 h-4 mr-2 text-gray-500" />
                  {isTeacherReq ? "備考（任意）" : "お問い合わせ内容"}
                  {!isTeacherReq && <span className="text-red-500 ml-1">*</span>}
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required={!isTeacherReq}
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none text-gray-800"
                  placeholder={isTeacherReq ? "補足情報があればご記入ください。" : "お問い合わせ内容をご記入ください。"}
                />
              </div>

              {/* 送信 */}
              <div className="pt-6">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-4 px-8 rounded-lg transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg hover:shadow-xl"
                >
                  <div className="flex items-center justify-center">
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                        送信中...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5 mr-2" />
                        送信する
                      </>
                    )}
                  </div>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-gray-50 px-8 py-6 md:px-12">
            <p className="text-sm text-gray-600 text-center leading-relaxed">
              お送りいただいた内容は、営業日2〜3日以内にご返信いたします。
              <br />
              お急ぎの場合は、お電話にてお問い合わせください。
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            プライバシーポリシーに同意の上、送信してください
          </p>
        </div>
      </div>
    </div>
  )
}