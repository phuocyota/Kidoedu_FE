import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "../../components/user/css/ChatbotWidget.css";
import ChatBotKido from "../../assets/user/chatbot.png";

const API = `${process.env.REACT_APP_API_URL}/chatbot`;

export default function ChatbotWidget({ open }) {
    const [messages, setMessages] = useState([]);
    const [options, setOptions] = useState([]);
    const startKey = useRef(null);
    const isInit = useRef(false);

    /* ================= LOAD START NODE ================= */
    useEffect(() => {
        if (!isInit.current) {
            initChat();
            isInit.current = true;
        }
    }, []);

    const initChat = async () => {
        const res = await axios.get(`${API}/nodes`);
        const nodes = res.data;

        const startNode = nodes.find(n => n.isStart);
        if (!startNode) {
            console.error("❌ Không có node isStart");
            return;
        }

        startKey.current = startNode.key;
        pushBot(startNode.content);
        setOptions(startNode.options || []);
    };

    /* ================= HELPERS ================= */
    const pushBot = (text) => {
        setMessages(prev => [...prev, { from: "bot", text }]);
    };

    const pushUser = (text) => {
        setMessages(prev => [...prev, { from: "user", text }]);
    };

    const fixDeadEnd = (opts, key) => {
        if (!opts?.length && key !== startKey.current) {
            return [{ label: "⬅️ Quay lại menu", nextNodeKey: startKey.current }];
        }
        return opts || [];
    };

    /* ================= CLICK OPTION ================= */
    const handleOptionClick = async (opt) => {
        if (!opt.nextNodeKey) return;

        pushUser(opt.label);
        setOptions([]);

        try {
            const res = await axios.get(`${API}/nodes/${encodeURIComponent(opt.nextNodeKey)}`);
            const node = res.data;

            setTimeout(() => {
                pushBot(node.content);
                setOptions(fixDeadEnd(node.options, node.key));
            }, 300);
        } catch {
            pushBot("Mình chưa tải được nội dung này. Bạn quay lại menu nhé!");
            setOptions(fixDeadEnd());
        }
    };

    return (
        <div
            inert={!open}
            className={`chatbot-window ${open ? "show" : "hide"}`}
        >

            <div className="chatbot-header">
                <img src={ChatBotKido} className="bot-avatar" alt="bot" />
                <div>
                    <div className="chat-title">KidoBot – Trợ lý ảo</div>
                    <div className="chat-status">Đang hoạt động</div>
                </div>
            </div>

            <div className="chatbot-body">
                {messages.map((m, i) => (
                    <div key={i} className={`msg ${m.from}`}>
                        <div className="bubble">{m.text}</div>
                    </div>
                ))}
            </div>

            {options.length > 0 && (
                <div className="chat-options">
                    {options.map((o, i) => (
                        <button
                            key={i}
                            className="option-btn"
                            onClick={() => handleOptionClick(o)}
                            disabled={!o.nextNodeKey}
                        >
                            {o.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
