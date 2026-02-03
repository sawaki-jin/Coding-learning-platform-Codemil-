import { Link, useNavigate } from "react-router-dom";
import BlockPreview from "@/components/BlockPreview";

export default function Test() {
    const navigate = useNavigate();

    return (
        <div style={{ padding: 16 }}>
        <h1>Test ページ</h1>

        <h2>表示ブロックメニュー</h2>
        <div className="block-menu">
            <div className="block-menu-item">
            <BlockPreview
                blockType="preview_text_print"
                label="を表示"
                colour="#ff8a92"
                width={260}
                height={48}
                scale={1.0}
                onClick={() => navigate("/sample/1")}
            />
            </div>
            <div className="block-menu-item">
            <BlockPreview
                blockType="preview_text_print"
                label="メッセージを表示"
                colour="#ffb0c0"
                width={260}
                height={48}
                scale={1.0}
                onClick={() => navigate("/sample/2")}
            />
            </div>
            <div className="block-menu-item">
            <BlockPreview
                blockType="preview_text_print"
                label="結果を表示"
                colour="#ffa4a4"
                width={260}
                height={48}
                scale={1.0}
                onClick={() => navigate("/sample/3")}
            />
            </div>
            <div className="block-menu-item">
            <BlockPreview
                blockType="preview_text_print"
                label="ヒントを表示"
                colour="#ff9bb8"
                width={260}
                height={48}
                scale={1.0}
                onClick={() => navigate("/sample/4")}
            />
            </div>
            <div className="block-menu-item">
            <BlockPreview
                blockType="preview_text_print"
                label="スコアを表示"
                colour="#ff8fd0"
                width={260}
                height={48}
                scale={1.0}
                onClick={() => navigate("/sample/5")}
            />
            </div>
        </div>

        <div style={{ marginTop: 24 }}>
            <button onClick={() => navigate(-1)}>戻る</button>
            <Link to="/"><button>遷移</button></Link>
            <Link to="/setting"><button>設定</button></Link>
        </div>
        </div>
    );
}
