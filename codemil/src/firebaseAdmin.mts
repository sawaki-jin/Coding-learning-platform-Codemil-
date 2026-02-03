import admin from 'firebase-admin';
import serviceAccount from './credentials/serviceAccount.json' with { type: 'json' };

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
    });
}

export default admin;