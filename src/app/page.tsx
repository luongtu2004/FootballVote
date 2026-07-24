import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-1/4 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 opacity-[0.02]" style={{
          backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }} />
      </div>

      <div className="relative text-center max-w-2xl mx-auto px-6 py-20">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-2xl shadow-emerald-500/30 mb-6 text-4xl">
          ⚽
        </div>
        <h1 className="text-4xl sm:text-6xl font-black text-white mb-4 leading-tight">
          Football<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-600">Vote</span>
        </h1>
        <p className="text-lg sm:text-xl text-gray-400 mb-3">
          Hệ thống đăng ký đá bóng & chia tiền tự động
        </p>
        <p className="text-gray-500 text-sm mb-10 max-w-md mx-auto">
          Tạo link vote, quản lý danh sách người chơi, tự động tính tiền và thanh toán qua QR VietQR
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/admin"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-base hover:from-emerald-400 hover:to-emerald-500 transition-all shadow-lg shadow-emerald-500/25 active:scale-95"
          >
            🔐 Vào Admin Dashboard
          </Link>
          <Link
            href="/vote/demo-match-2025"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border border-gray-700/50 bg-gray-900/80 text-gray-300 hover:text-white hover:border-gray-600 font-semibold text-base transition-all active:scale-95"
          >
            👀 Xem Demo Trang Vote
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-16 text-left">
          {[
            { icon: '🗓️', title: 'Tạo trận đấu', desc: 'Nhập thông tin, chi phí, địa điểm và tạo link vote trong vài giây' },
            { icon: '💰', title: 'Chia tiền tự động', desc: 'Tự động tính toán số tiền mỗi người khi có người mới đăng ký' },
            { icon: '📱', title: 'QR Chuyển khoản', desc: 'Sinh mã QR VietQR với số tiền chính xác, quét là chuyển' },
          ].map((f) => (
            <div key={f.title} className="bg-gray-900/60 border border-gray-700/40 rounded-2xl p-5 hover:border-emerald-500/30 transition-all">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-white mb-1">{f.title}</h3>
              <p className="text-sm text-gray-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
