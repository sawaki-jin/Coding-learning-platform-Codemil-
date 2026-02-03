// userを取得
export const fetchUsers = async () => {
    const response = await fetch('/api/users');
    return response.json();
};

// userを作成
export const createUser = async (name: string, password: string, authority: string, rank?: string) => {
    const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
        'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, password, authority, rank }),
    });

    if (!response.ok) {
        throw new Error('Failed to create user');
    }

    return response.json();
};

// 問題を取得
export const fetchQuestions = async () => {
    const response = await fetch('/api/questions');
    const body = await response.json();
    // サーバは { rows } で返す。将来配列直返しでも動くように吸収
    const rows: any[] = Array.isArray(body) ? body : Array.isArray(body?.rows) ? body.rows : [];
    return rows;
};

export const fetchQuestionById = async (id: number) => {
    const response = await fetch(`/api/questions/${id}`);
    return response.json();
};

// 問題を作成
export const createQuestion = async (title: string,question: string, answer: string, creator: string, text_input?: string) => {
    const response = await fetch('/api/questions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title, question, answer, creator, text_input}),
    });

    if (!response.ok) {
        throw new Error('Failed to create question');
    }

    return response.json();
};

// 問題を削除
export const deleteQuestion = async (id: number) => {
    const response = await fetch(`/api/questions/${id}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        throw new Error('Failed to delete question');
    }

    return response.json();
};