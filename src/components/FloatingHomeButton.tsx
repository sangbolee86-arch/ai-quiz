import { useNavigate } from 'react-router-dom';

export default function FloatingHomeButton() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/')}
      className="fixed bottom-6 right-6 z-50 bg-white border border-gray-200 shadow-lg hover:shadow-xl text-gray-600 hover:text-indigo-600 hover:border-indigo-300 rounded-full w-12 h-12 flex items-center justify-center text-xl transition-all"
      title="홈으로"
    >
      🏠
    </button>
  );
}
