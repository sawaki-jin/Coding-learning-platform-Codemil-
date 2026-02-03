import { auth } from '../firebaseConfig';
import { signOut } from 'firebase/auth';
import Cookies from 'js-cookie';
import { useNavigate } from 'react-router-dom';

export const useLogout = () => {
    const navigate = useNavigate();

    const logout = async () => {
        try {
        await signOut(auth);
        Cookies.remove('user');
        navigate('/login');
        } catch (err) {
        console.error('ログアウト失敗:', err);
        }
    };

    return logout;
};