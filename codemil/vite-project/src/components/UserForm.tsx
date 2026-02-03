import React, { useState } from 'react';
import { createUser } from '../api';
import { Button } from "@/components/ui/button";

type Props = {
    onUserCreated: () => void;
};

const UserForm: React.FC<Props> = ({ onUserCreated }) => {
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [authority, setAuthority] = useState('');
    const [rank, setRank] = useState('');

    const handleSubmit = async () => {
        try {
        await createUser(name, password, authority, rank);
        setName('');
        setPassword('');
        setAuthority('');
        setRank('');
        onUserCreated(); // ユーザー一覧の更新を通知
        } catch (error) {
        console.error('Failed to create user:', error);
        }
    };

    return (
    <div>
        <h2>ユーザー追加</h2>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="名前" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="パスワード" />
        <input type="text" value={authority} onChange={(e) => setAuthority(e.target.value)} placeholder="権限" />
        <input type="text" value={rank} onChange={(e) => setRank(e.target.value)} placeholder="ランク (任意)" />
        <Button variant="secondary" onClick={handleSubmit}>ユーザー追加</Button>
    </div>
    );
};

export default UserForm;