import { useNavigate } from 'react-router-dom';
import { Navbar, Footer } from '../components/layout';
import { Button } from '../components/ui';
import { WifiOff } from 'lucide-react';

const Offline = () => {
    const navigate = useNavigate();

    const handleRetry = () => {
        if (navigator.onLine) {
            window.location.reload();
        } else {
            alert('Aún no hay conexión a internet. Revisa tu red e intenta de nuevo.');
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg-color)' }}>
            <Navbar />

            <main style={{ 
                flexGrow: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                justifyContent: 'center', 
                alignItems: 'center', 
                padding: '110px 20px',
                textAlign: 'center'
            }}>
                <div style={{ 
                    background: 'rgba(239, 68, 68, 0.1)',
                    color: '#EF4444',
                    padding: '30px', 
                    borderRadius: '50%', 
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <WifiOff size={64} strokeWidth={1.5} />
                </div>

                <h1 style={{ 
                    fontSize: '32px', 
                    fontWeight: '900', 
                    color: 'var(--color-dark)', 
                    margin: '0 0 10px 0',
                    lineHeight: '1'
                }}>
                    Sin conexión a internet
                </h1>

                <p style={{ 
                    fontSize: '16px', 
                    color: 'var(--text-light)', 
                    maxWidth: '500px', 
                    marginBottom: '30px',
                    lineHeight: '1.6'
                }}>
                    Lo sentimos, parece que tu conexión se ha interrumpido en pleno vuelo. Por favor, verifica tu red Wi-Fi o datos móviles e intenta nuevamente.
                </p>

                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <Button variant="primary" onClick={handleRetry}>
                        Reintentar conexión
                    </Button>
                    <Button variant="outline-dark" onClick={() => navigate('/')}>
                        Volver al Inicio
                    </Button>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default Offline;