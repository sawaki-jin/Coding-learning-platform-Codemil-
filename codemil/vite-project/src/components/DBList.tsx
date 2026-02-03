import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import UserForm from './UserForm';
// import QuestionForm from './QuestionForm';
import { fetchUsers, fetchQuestions, deleteQuestion } from '../api';
import { Button } from "@/components/ui/button";

// Props の型定義
interface DBListProps {
    onSelectQuestion: (id: number) => void;
}

const DBList: React.FC<DBListProps> = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState<{ user_id: number; name: string }[]>([]);
    const [questions, setQuestions] = useState<{ question_id: number; title: string; answer: string; text_input: string; creator: string }[]>([]);

    useEffect(() => {
        const loadUsers = async () => {
        const data = await fetchUsers();
        setUsers(data);
        };

        const loadQuestions = async () => {
        const data = await fetchQuestions();
        setQuestions(data.rows);
        };

        loadUsers();
        loadQuestions();
    }, []);

    const handleDeleteQuestion = async (questionId: number) => {
        if (!window.confirm('この問題を削除しますか？')) return;
            try {
                await deleteQuestion(questionId);
            // **削除成功後、リストを更新**
                setQuestions((prevQuestions) => prevQuestions.filter(q => q.question_id !== questionId));
            } catch (error) {
                console.error('削除に失敗しました:', error);
            }
        };

    return (
        <div>
            <div className="users">
                <br />
                <h2>ユーザー一覧</h2>
                <ul>
                {users.map((user) => (
                    <li key={user.user_id}>ID:{user.user_id} - {user.name}</li>
                ))}
                </ul>
            </div>
            <br />
            <div className="questions">
                <h2>問題一覧</h2>
                <ul>
                {questions.map((q) => (
                    <li key={q.question_id}>
                    <Button variant="secondary" onClick={() => navigate(`/question/${q.question_id}`)}>
                        タイトル：{q.title} - 答え：{q.answer} - 入力値：{q.text_input} (作成者: {q.creator})
                    </Button>
                    <Button variant="secondary" onClick={() => handleDeleteQuestion(q.question_id)} style={{ color: 'red' }}>
                        削除
                    </Button>
                    </li>
                ))}
                </ul>
            </div>
            <br />
            {/* <UserForm onUserCreated={async () => setUsers(await fetchUsers())} />
            <QuestionForm onQuestionCreated={async () => setQuestions((await fetchQuestions()).rows)} /> */}
        </div>
    );
};

export default DBList;
