import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Pencil, Check, X } from 'lucide-react';

type inputModeType = 'none' | 'text' | 'tel' | 'email' | 'numeric' | 'decimal' | 'search' | 'url';

interface Props {
    label: string;
    value: string | null;
    type?: string;
    onSave: (v: string) => Promise<string | void>;
    preventTyping?: boolean;

    inputMode?: inputModeType;
    getDraftFromValue?: (v: string | null) => string;
    formatDisplay?: (v: string | null) => string;
    sanitizeDraft?: (raw: string, prev: string) => string;
}

export default function EditableField({
    label,
    value,
    type = 'text',
    onSave,
    preventTyping = false,
    inputMode,
    getDraftFromValue,
    formatDisplay,
    sanitizeDraft,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(
        () => (getDraftFromValue ? getDraftFromValue(value) : value ?? '')
    );
    const [error, setError] = useState('');

    const save = async () => {
        const res = await onSave(draft);
        if (typeof res === 'string' && res !== '') {
        setError(res);
        } else {
        setError('');
        setEditing(false);
        }
    };

    const displayText =
        formatDisplay !== undefined
        ? formatDisplay(value)
        : value ?? '（未設定）';

    return (
        <div className="flex flex-col py-1">
        <div className="flex items-center gap-2">
            <span className="w-32 font-semibold">{label}</span>
            {editing ? (
            <>
                <Input
                type={type}
                value={draft}
                onChange={e => {
                    const raw = e.target.value;
                    const next = sanitizeDraft ? sanitizeDraft(raw, draft) : raw;
                    setDraft(next);
                }}
                className="flex-1"
                onKeyDown={
                    preventTyping
                    ? e => {
                        if (e.key !== 'Tab') {
                            e.preventDefault();
                        }
                        }
                    : undefined
                }
                onPaste={preventTyping ? e => e.preventDefault() : undefined}
                onDrop={preventTyping ? e => e.preventDefault() : undefined}
                inputMode={preventTyping ? 'none' : inputMode}
                />
                <Button size="icon" onClick={save}>
                <Check size={18} />
                </Button>
                <Button
                variant="outline"
                size="icon"
                onClick={() => setEditing(false)}
                >
                <X size={18} />
                </Button>
            </>
            ) : (
            <>
                <span className="flex-1">{displayText}</span>
                <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                    const initial = getDraftFromValue
                    ? getDraftFromValue(value)
                    : value ?? '';
                    setDraft(initial);
                    setError('');
                    setEditing(true);
                }}
                >
                <Pencil size={18} />
                </Button>
            </>
            )}
        </div>
        {error && <p className="text-red-600 text-sm pl-32">{error}</p>}
        </div>
    );
}