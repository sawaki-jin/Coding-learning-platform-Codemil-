import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import NavbarSidebarLayout from './components/NavBar';
import Admin from './pages/Admin';
import Test from './pages/Test';
import Setting from './pages/Setting';
import MemoFab from './components/MemoFab';
import NotePad, { type MemoView } from './components/NotePadComponent';
import QuestionPage from './pages/QuestionPage';
import FreeNotePad from './pages/NotePad';
import Profile from './pages/Profile';
import { SettingsProvider } from './pages/Setting';
import Login from './pages/Login';
import CreateAccount from './pages/CreateAccount';
import CreateAccountConfirm from './pages/CreateAccount_Confirm';
import CreateTeacherAccount from './pages/CreateTeacherAccount';
import CreateTeacherAccountConfirm from './pages/CreateTeacherAccount_Confirm';
import VerifyEmail from './pages/VerifyEmail';
import ChangeEmail from './pages/ChangeEmail';
import ChangePassword from './pages/ChangePassword';
import EmailVerified from './pages/Email-verified';
import ForgotPassword from './pages/ForgotPassword';
import { AuthProvider } from './contexts/AuthContext';
import { RequireAuth } from './components/RequireAuth'
import Contact from './pages/Contact';
import Top from './pages/Top';
import DrillList from './pages/DrillList';
import QuestionList from './pages/QuestionList';
import Textbook0 from './pages/textbooks/textbook0';
import Textbook1 from './pages/textbooks/textbook1';
import Textbook2 from './pages/textbooks/textbook2';
import Textbook3 from './pages/textbooks/textbook3';
import Textbook4 from './pages/textbooks/textbook4';
import Textbook5 from './pages/textbooks/textbook5';
import Textbook6 from './pages/textbooks/textbook6';
import Textbook7 from './pages/textbooks/textbook7';
import Textbook8 from './pages/textbooks/textbook8';
import Textbook9 from './pages/textbooks/textbook9';
import Textbook10 from './pages/textbooks/textbook10';
import Textbook11 from './pages/textbooks/textbook11';
import Textbook12 from './pages/textbooks/textbook12';
import Textbook13 from './pages/textbooks/textbook13';
import Drill1 from './pages/drills/Drill1';
import Drill2 from './pages/drills/Drill2';
import Drill3 from './pages/drills/Drill3';
import Drill4 from './pages/drills/Drill4';
import Drill5 from './pages/drills/Drill5';
import Drill6 from './pages/drills/Drill6';
import Drill7 from './pages/drills/Drill7';
import Drill8 from './pages/drills/Drill8';
import Drill9 from './pages/drills/Drill9';
import Drill10 from './pages/drills/Drill10';
import Drill11 from './pages/drills/Drill11';
import Drill12 from './pages/drills/Drill12';
import Drill13 from './pages/drills/Drill13';
import Drill14 from './pages/drills/Drill14';
import Drill15 from './pages/drills/Drill15';
import { NavConfirmProvider } from './contexts/NavConfirmContext';
import Textbook from './pages/textbook'; // 教科書
import QuestionCreate from './pages/QuestionCreate';
import MyQuestions from './pages/MyQuestions';
import QuestionEdit from './pages/QuestionEdit';
import Help from './pages/help';
import LimitedQuestionList from './pages/LimitedQuestionList';
import LimitedQuestionCreate from './pages/LimitedQuestionCreate';
import LimitedQuestionEdit from './pages/LimitedQuestionEdit';
import Ranking from './pages/Ranking';
import TeacherHome from './pages/TeacherHome';
import StudentCreate from './pages/StudentCreate';
import StudentQuestionProgress from './pages/StudentQuestionProgress';
import TeacherQuestionManager from './pages/TeacherQuestionManager';
import StudentTeacherQuestions from './pages/StudentTeacherQuestions';
import Shop from './pages/Shop';

const AppRoutes: React.FC = () => {
    const [view, setView] = useState<MemoView>('none');
    const location = useLocation();


    const hideMemoAndNavbar =
        ['/login', '/create-account', '/verify-email', '/create-account-confirm', '/create-teacher-account-confirm'].includes(location.pathname);

    return (
        <SettingsProvider>
        {!hideMemoAndNavbar && (
            <>
            <NotePad view={view} setView={setView} />
            </>
        )}
        <Routes>
            {/* Navbar付きのページ（ログイン必須） */}
            <Route element={<NavbarSidebarLayout />}>
                <Route index element={<RequireAuth><Top /></RequireAuth>} />
                <Route path="test" element={<RequireAuth><Test /></RequireAuth>} />
                <Route path="setting" element={<RequireAuth><Setting /></RequireAuth>} />
                <Route path="help" element={<RequireAuth><Help /></RequireAuth>} />
                <Route path="question/:id" element={<RequireAuth><QuestionPage /></RequireAuth>} />
                <Route path="notepad" element={<RequireAuth><FreeNotePad /></RequireAuth>} />
                <Route path="profile" element={<RequireAuth><Profile /></RequireAuth>} />
                <Route path="change-email" element={<RequireAuth><ChangeEmail /></RequireAuth>} />
                <Route path="change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />
                <Route path="contact" element={<RequireAuth><Contact /></RequireAuth>} />
                <Route path="admin" element={<RequireAuth><Admin /></RequireAuth>} />
                <Route path="textbook/chapter/0" element={<RequireAuth><Textbook0 /></RequireAuth>} />
                <Route path="textbook/chapter/1" element={<RequireAuth><Textbook1 /></RequireAuth>} />
                <Route path="textbook/chapter/2" element={<RequireAuth><Textbook2 /></RequireAuth>} />
                <Route path="textbook/chapter/3" element={<RequireAuth><Textbook3 /></RequireAuth>} />
                <Route path="textbook/chapter/4" element={<RequireAuth><Textbook4 /></RequireAuth>} />
                <Route path="textbook/chapter/5" element={<RequireAuth><Textbook5 /></RequireAuth>} />
                <Route path="textbook/chapter/6" element={<RequireAuth><Textbook6 /></RequireAuth>} />
                <Route path="textbook/chapter/7" element={<RequireAuth><Textbook7 /></RequireAuth>} />
                <Route path="textbook/chapter/8" element={<RequireAuth><Textbook8 /></RequireAuth>} />
                <Route path="textbook/chapter/9" element={<RequireAuth><Textbook9 /></RequireAuth>} />
                <Route path="textbook/chapter/10" element={<RequireAuth><Textbook10 /></RequireAuth>} />
                <Route path="textbook/chapter/11" element={<RequireAuth><Textbook11 /></RequireAuth>} />
                <Route path="textbook/chapter/12" element={<RequireAuth><Textbook12 /></RequireAuth>} />
                <Route path="textbook/chapter/13" element={<RequireAuth><Textbook13 /></RequireAuth>} />
                <Route path="drill" element={<RequireAuth><DrillList /></RequireAuth>} />
                <Route path="drill/1" element={<RequireAuth><Drill1 /></RequireAuth>} />
                <Route path="drill/2" element={<RequireAuth><Drill2 /></RequireAuth>} />
                <Route path="drill/3" element={<RequireAuth><Drill3 /></RequireAuth>} />
                <Route path="drill/4" element={<RequireAuth><Drill4 /></RequireAuth>} />
                <Route path="drill/5" element={<RequireAuth><Drill5 /></RequireAuth>} />
                <Route path="drill/6" element={<RequireAuth><Drill6 /></RequireAuth>} />
                <Route path="drill/7" element={<RequireAuth><Drill7 /></RequireAuth>} />
                <Route path="drill/8" element={<RequireAuth><Drill8 /></RequireAuth>} />
                <Route path="drill/9" element={<RequireAuth><Drill9 /></RequireAuth>} />
                <Route path="drill/10" element={<RequireAuth><Drill10 /></RequireAuth>} />
                <Route path="drill/11" element={<RequireAuth><Drill11 /></RequireAuth>} />
                <Route path="drill/12" element={<RequireAuth><Drill12 /></RequireAuth>} />
                <Route path="drill/13" element={<RequireAuth><Drill13 /></RequireAuth>} />
                <Route path="drill/14" element={<RequireAuth><Drill14 /></RequireAuth>} />
                <Route path="drill/15" element={<RequireAuth><Drill15 /></RequireAuth>} />
                <Route path="question" element={<RequireAuth><QuestionList /></RequireAuth>} />
                <Route path="question/create" element={<RequireAuth><QuestionCreate /></RequireAuth>} />
                <Route path="question/mine" element={<RequireAuth><MyQuestions /></RequireAuth>} />
                <Route path="question/edit/:id" element={<RequireAuth><QuestionEdit /></RequireAuth>} />
                <Route path="email-verified" element={<EmailVerified />} />
                <Route path='textbook' element={<RequireAuth><Textbook /></RequireAuth>} />
                <Route path="limited-questions" element={<RequireAuth><LimitedQuestionList /></RequireAuth>} />
                <Route path="limited/create" element={<RequireAuth><LimitedQuestionCreate /></RequireAuth>} />
                <Route path="limited/edit/:id" element={<RequireAuth><LimitedQuestionEdit /></RequireAuth>} />
                <Route path="ranking" element={<RequireAuth><Ranking /></RequireAuth>} />
                <Route path="teacher/home" element={<RequireAuth><TeacherHome /></RequireAuth>} />
                <Route path="teacher/students/create" element={<RequireAuth><StudentCreate /></RequireAuth>} />
                <Route path="teacher/progress" element={<RequireAuth><StudentQuestionProgress /></RequireAuth>} />
                <Route path="teacher/questions" element={<RequireAuth><TeacherQuestionManager /></RequireAuth>} />
                <Route path="student/teacher-questions" element={<RequireAuth><StudentTeacherQuestions /></RequireAuth>} />
                <Route path="shop" element={<RequireAuth><Shop /></RequireAuth>} />
            </Route>

            {/* ログイン不要ページ */}
            <Route path="login" element={<Login />} />
            <Route path="create-account" element={<CreateAccount />} />
            <Route path="create-account-confirm" element={<CreateAccountConfirm />} />
            <Route path="create-teacher-account" element={<CreateTeacherAccount />} />
            <Route path="create-teacher-account-confirm" element={<CreateTeacherAccountConfirm />} />
            <Route path="verify-email" element={<VerifyEmail />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
        </Routes>
        </SettingsProvider>
    );
};

const App: React.FC = () => {
    return (
        <NavConfirmProvider>
            <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
            </BrowserRouter>
        </NavConfirmProvider>
    );
};

export default App;