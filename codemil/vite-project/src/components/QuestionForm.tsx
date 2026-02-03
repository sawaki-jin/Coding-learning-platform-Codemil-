import React, { useState } from 'react';
import { createQuestion } from '../api.js';
import { Button } from "@/components/ui/button";

type Props = {
  onQuestionCreated: () => void;
};

const QuestionForm: React.FC<Props> = ({ onQuestionCreated }) => {
  const [title, setTitle] = useState(''); // タイトルを追加
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [text_input, setText_Input] = useState('');
  const [creator, setCreator] = useState('');

  const handleSubmit = async () => {
    try {
      await createQuestion(title,question, answer, creator, text_input);
      setTitle('');
      setQuestion('');
      setAnswer('');
      setText_Input('');
      setCreator('');
      onQuestionCreated(); // 問題一覧の更新を通知
    } catch (error) {
      console.error('Failed to create question:', error);
    }
  };

  return (
    <div>
      <h2>問題追加</h2>
      <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="タイトル" />
      <textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="問題"  cols={80} />
      <input type="text" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="答え" />
      <input type="text" value={text_input} onChange={(e) => setText_Input(e.target.value)} placeholder="入力値 (任意)" />
      <input type="text" value={creator} onChange={(e) => setCreator(e.target.value)} placeholder="作成者" />
      <Button variant="secondary" onClick={handleSubmit}>問題追加</Button>
    </div>
  );
};

export default QuestionForm;