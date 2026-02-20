import { AccountView } from '@neondatabase/neon-js/auth/react/ui';
import { useParams } from 'react-router';

export default function Account() {
    const { pathname } = useParams();
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return (
        <div
            style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '100vh',
                padding: '2rem 1rem',
                backgroundColor: isDark ? '#000000' : '#ffffff',
            }}
        >
            <AccountView pathname={pathname} />
        </div>
    );
}
