
import React, { useState } from 'react';
import { UserProfile } from '../types';

interface AuthModalProps {
  onClose: () => void;
  onLoginSuccess: (username: string, profileData?: Partial<UserProfile>) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Login Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Register Fields
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');

  const [error, setError] = useState<string | null>(null);

  // Máscaras de Input
  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length > 11) v = v.slice(0, 11);
      v = v.replace(/(\d{3})(\d)/, '$1.$2');
      v = v.replace(/(\d{3})(\d)/, '$1.$2');
      v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
      setCpf(v);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length > 11) v = v.slice(0, 11);
      v = v.replace(/^(\d{2})(\d)/g, '($1) $2');
      v = v.replace(/(\d)(\d{4})$/, '$1-$2');
      setPhone(v);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    // Simulação de validação e API
    setTimeout(() => {
      if (!email || !password) {
        setError("E-mail e senha são obrigatórios.");
        setIsLoading(false);
        return;
      }

      if (isRegister) {
        if (password !== confirmPassword) {
            setError("As senhas não coincidem.");
            setIsLoading(false);
            return;
        }
        if (!username) {
            setError("Escolha um nome de usuário.");
            setIsLoading(false);
            return;
        }
        if (!fullName || !cpf || !phone) {
            setError("Preencha todos os dados pessoais.");
            setIsLoading(false);
            return;
        }
        if (cpf.length < 14) { // 000.000.000-00
            setError("CPF inválido.");
            setIsLoading(false);
            return;
        }
      }

      // Sucesso simulado
      const finalUsername = username || email.split('@')[0];
      
      const profileData: Partial<UserProfile> | undefined = isRegister ? {
          fullName,
          cpf,
          phone,
          email
      } : undefined;

      onLoginSuccess(finalUsername, profileData);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-in fade-in zoom-in-95 duration-300">
      <div className="bg-[#09090b] w-full max-w-md rounded-3xl border border-white/10 shadow-2xl flex flex-col overflow-hidden relative max-h-[90vh]">
        
        {/* Background Decorative Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#e51a31]/10 rounded-full blur-[80px] pointer-events-none" />

        {/* Close Button */}
        <button onClick={onClose} className="absolute top-4 right-4 text-white/30 hover:text-white transition-colors z-20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>

        {/* Header */}
        <div className="pt-8 px-8 pb-4 text-center relative z-10 shrink-0">
             <div className="flex items-center justify-center gap-2 mb-4">
                <div className="w-12 h-12 bg-[#e51a31] rounded-xl flex items-center justify-center font-black italic shadow-[0_0_20px_rgba(229,26,49,0.5)] text-2xl text-white">A</div>
             </div>
             <h2 className="text-3xl font-black italic text-white uppercase tracking-tighter mb-1">
                 {isRegister ? 'Criar Conta' : 'Acessar Conta'}
             </h2>
             <p className="text-xs text-white/50 font-bold uppercase tracking-widest">{isRegister ? 'Junte-se à Elite' : 'Bem-vindo de volta'}</p>
        </div>

        {/* Form Scrollable Area */}
        <div className="px-8 pb-8 flex-1 overflow-y-auto no-scrollbar relative z-10">
            {error && (
                <div className="mb-4 p-3 rounded-xl bg-[#e51a31]/10 border border-[#e51a31]/30 text-[#e51a31] text-xs font-bold text-center animate-in slide-in-from-top-2">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                
                {isRegister && (
                    <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">Nome Completo</label>
                            <input 
                                type="text" 
                                placeholder="Titular da Conta"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">CPF</label>
                                <input 
                                    type="text" 
                                    placeholder="000.000.000-00"
                                    value={cpf}
                                    onChange={handleCpfChange}
                                    maxLength={14}
                                    className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">Celular</label>
                                <input 
                                    type="text" 
                                    placeholder="(00) 00000-0000"
                                    value={phone}
                                    onChange={handlePhoneChange}
                                    maxLength={15}
                                    className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">Usuário</label>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="Apelido no jogo"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                                />
                            </div>
                        </div>
                    </div>
                )}

                <div className="space-y-1">
                    <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">E-mail</label>
                    <div className="relative">
                        <input 
                            type="email" 
                            placeholder="seu@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">Senha</label>
                    <div className="relative">
                        <input 
                            type="password" 
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                        />
                    </div>
                </div>

                {isRegister && (
                    <div className="space-y-1 animate-in fade-in slide-in-from-top-2">
                        <label className="text-[9px] font-black text-white/40 uppercase tracking-widest pl-1">Confirmar Senha</label>
                        <div className="relative">
                            <input 
                                type="password" 
                                placeholder="••••••••"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full bg-[#141516] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#e51a31] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                            />
                        </div>
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={isLoading}
                    className="mt-4 w-full bg-[#e51a31] hover:bg-[#ff1f3a] text-white py-4 rounded-xl font-black uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(229,26,49,0.3)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xs"
                >
                    {isLoading && <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin" />}
                    {isLoading ? 'Aguarde...' : (isRegister ? 'Finalizar Cadastro' : 'Acessar Plataforma')}
                </button>

                {!isRegister && (
                    <div className="space-y-4 mt-4">
                        <div className="relative flex py-1 items-center">
                            <div className="flex-grow border-t border-white/10"></div>
                            <span className="flex-shrink-0 mx-4 text-white/30 text-[9px] uppercase font-bold">Ou acesse com</span>
                            <div className="flex-grow border-t border-white/10"></div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <button type="button" className="bg-[#141516] hover:bg-[#1f2022] border border-white/10 rounded-xl py-3 flex items-center justify-center gap-2 transition-colors">
                                <span className="text-[10px] font-bold text-white/80 uppercase">Google</span>
                            </button>
                            <button type="button" className="bg-[#141516] hover:bg-[#1f2022] border border-white/10 rounded-xl py-3 flex items-center justify-center gap-2 transition-colors">
                                <span className="text-[10px] font-bold text-white/80 uppercase">Apple</span>
                            </button>
                        </div>
                    </div>
                )}

            </form>

            <div className="mt-6 text-center">
                <p className="text-xs text-white/50">
                    {isRegister ? 'Já tem uma conta?' : 'Ainda não tem conta?'}
                    <button 
                        onClick={() => setIsRegister(!isRegister)}
                        className="ml-1 text-[#e51a31] font-black hover:underline uppercase tracking-wide"
                    >
                        {isRegister ? 'Entrar' : 'Cadastre-se'}
                    </button>
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
