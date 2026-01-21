
import React, { useState, useEffect } from 'react';

interface FanPageProps {
  onEnter: () => void;
}

// --- DATA ---

const HERO_SLIDES = [
    {
        id: 1,
        title: "A PLATAFORMA N°1 DA NAÇÃO",
        subtitle: "Junte-se à elite. Multiplicadores altos, saques via PIX em segundos e a segurança que você merece.",
        cta: "COMEÇAR AGORA",
        image: "https://images.unsplash.com/photo-1642425149856-639db5c97798?q=80&w=2832&auto=format&fit=crop", 
        overlayColor: "from-black via-[#100000] to-transparent"
    },
    {
        id: 2,
        title: "INTELIGÊNCIA ARTIFICIAL TRADER",
        subtitle: "Tecnologia de análise gráfica automatizada. Nosso robô lê o mercado e opera por você.",
        cta: "VER TECNOLOGIA",
        image: "https://images.unsplash.com/photo-1639322537228-ad7117a3a63b?q=80&w=2940&auto=format&fit=crop", 
        overlayColor: "from-black via-[#100000] to-transparent"
    }
];

const FanPage: React.FC<FanPageProps> = ({ onEnter }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-[#050505] text-white min-h-screen font-sans selection:bg-[#e51a31] selection:text-white overflow-x-hidden">
      
      {/* Navbar AeroFLA Style */}
      <nav className="fixed top-0 left-0 w-full z-50 px-6 py-4 transition-all duration-300 bg-[#09090b]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-2 group cursor-pointer" onClick={onEnter}>
                <div className="w-10 h-10 bg-[#e51a31] rounded-xl flex items-center justify-center font-black italic text-white shadow-[0_0_15px_rgba(229,26,49,0.4)] text-xl">A</div>
                <span className="font-black italic tracking-tighter text-2xl text-white">Aero<span className="text-[#e51a31]">FLA</span></span>
            </div>
            <div className="flex gap-3">
                <button 
                    onClick={onEnter}
                    className="px-6 py-2.5 rounded-xl border border-white/10 text-white text-xs font-black uppercase tracking-widest hover:bg-white/5 transition-all"
                >
                    Entrar
                </button>
                <button 
                    onClick={onEnter}
                    className="px-6 py-2.5 rounded-xl bg-[#e51a31] hover:bg-[#ff1f3a] text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-[#e51a31]/20 active:scale-95 transition-all flex items-center gap-2"
                >
                    Criar Conta
                </button>
            </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative h-[90vh] min-h-[650px] w-full overflow-hidden bg-black">
            {HERO_SLIDES.map((slide, index) => (
                <div 
                    key={slide.id}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                >
                    <div className="absolute inset-0 overflow-hidden opacity-40">
                        <img 
                            src={slide.image} 
                            alt="Background" 
                            className="w-full h-full object-cover grayscale mix-blend-luminosity"
                        />
                    </div>
                    <div className={`absolute inset-0 bg-gradient-to-r ${slide.overlayColor}`} />
                    
                    <div className="absolute inset-0 flex items-center">
                        <div className="max-w-7xl mx-auto px-6 w-full pt-20">
                            <div className={`max-w-3xl transform transition-all duration-1000 ${index === currentSlide ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                                <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full border border-[#e51a31]/30 bg-[#e51a31]/10">
                                    <span className="w-2 h-2 rounded-full bg-[#e51a31] animate-pulse shadow-[0_0_10px_#e51a31]"></span>
                                    <span className="text-[#e51a31] text-[10px] font-black uppercase tracking-widest">Sistema Oficial AeroFLA</span>
                                </div>
                                <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black italic text-white uppercase tracking-tighter leading-[0.9] mb-6 drop-shadow-2xl">
                                    {slide.title}
                                </h1>
                                <p className="text-lg sm:text-xl text-white/60 mb-10 font-medium leading-relaxed max-w-xl border-l-4 border-[#e51a31] pl-6">
                                    {slide.subtitle}
                                </p>
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <button 
                                        onClick={onEnter}
                                        className="bg-[#e51a31] text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-[#ff1f3a] transition-all shadow-[0_0_40px_rgba(229,26,49,0.3)] hover:shadow-[0_0_60px_rgba(229,26,49,0.5)] active:scale-95 text-sm"
                                    >
                                        {slide.cta}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
      </section>

      {/* Stats Ticker */}
      <div className="w-full bg-[#1b1c1d] border-y border-white/5 py-4">
            <div className="max-w-7xl mx-auto px-6 flex justify-between items-center text-xs font-bold uppercase tracking-widest text-white/40">
                <span>Jogadores Online: <span className="text-white">12.450</span></span>
                <span>Saques Hoje: <span className="text-[#28a745]">R$ 1.2M+</span></span>
                <span className="hidden md:inline">Hash SHA-256: <span className="text-[#e51a31]">Verificado</span></span>
            </div>
      </div>

      {/* Game Features */}
      <section className="py-24 px-6 bg-[#09090b]">
          <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-[#1b1c1d] p-8 rounded-3xl border border-white/5 hover:border-[#e51a31]/50 transition-colors group">
                      <div className="w-12 h-12 rounded-xl bg-[#e51a31]/10 flex items-center justify-center text-[#e51a31] mb-6 group-hover:bg-[#e51a31] group-hover:text-white transition-all">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                      </div>
                      <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-2">Saque PIX Instantâneo</h3>
                      <p className="text-sm text-white/50">Sem burocracia. O dinheiro cai na sua conta em segundos após o saque no jogo.</p>
                  </div>
                  <div className="bg-[#1b1c1d] p-8 rounded-3xl border border-white/5 hover:border-[#e51a31]/50 transition-colors group">
                      <div className="w-12 h-12 rounded-xl bg-[#e51a31]/10 flex items-center justify-center text-[#e51a31] mb-6 group-hover:bg-[#e51a31] group-hover:text-white transition-all">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                      </div>
                      <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-2">Robô Trader Incluso</h3>
                      <p className="text-sm text-white/50">Configure sua meta e deixe nossa IA operar com proteção de banca avançada.</p>
                  </div>
                  <div className="bg-[#1b1c1d] p-8 rounded-3xl border border-white/5 hover:border-[#e51a31]/50 transition-colors group">
                      <div className="w-12 h-12 rounded-xl bg-[#e51a31]/10 flex items-center justify-center text-[#e51a31] mb-6 group-hover:bg-[#e51a31] group-hover:text-white transition-all">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                      </div>
                      <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-2">Provably Fair</h3>
                      <p className="text-sm text-white/50">Auditoria pública. Você pode verificar o hash de cada rodada para garantir a honestidade.</p>
                  </div>
              </div>
          </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-black py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
                <span className="font-black italic tracking-tighter text-2xl text-white">Aero<span className="text-[#e51a31]">FLA</span></span>
            </div>
            <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest">
                &copy; 2024 AeroFLA Gaming. Todos os direitos reservados.
            </p>
        </div>
      </footer>

    </div>
  );
};

export default FanPage;
