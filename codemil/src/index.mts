import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import usersRouter from './routes/users.mjs';
import questionsRouter from './routes/questions.mjs';
import authRoutes from './routes/auth.mjs';
import profileRouter from './routes/profile.mjs';
import contactRouter from './routes/contact.mjs';
import drillRouter from './routes/drill.mts'
import textbookRouter from './routes/textbook.mts';
import limitedquestionRouter from './routes/limited_questions.mts';
import ranking from './routes/ranking.mts';
import teachers from './routes/teachers.mts';
import admin_teachers from './routes/admin_teachers.mts';
import shopRouter from './routes/shop.mts';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// SPAのルーティング
app.use('/api/users', usersRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRouter);
app.use('/api/contact', contactRouter);
app.use('/api/drill', drillRouter);
app.use('/api/textbooks', textbookRouter);
app.use('/api/limited-questions', limitedquestionRouter);
app.use('/api/limited_questions', limitedquestionRouter);
app.use('/api/ranking', ranking);
app.use('/api/teachers', teachers);
app.use('/api/admin', admin_teachers);
app.use('/api/shop', shopRouter);

app.listen(PORT,() => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});