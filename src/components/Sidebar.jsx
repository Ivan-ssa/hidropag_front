// src/components/Sidebar.jsx
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Building2, Users, PieChart, Settings,
  LogOut, Droplets, Store, UserCog, ClipboardCheck, Contact, ShieldCheck,
  ChevronLeft, ChevronRight
} from 'lucide-react';

export default function Sidebar({ collapsed, setCollapsed }) {
  const navigate = useNavigate();

  const nome = localStorage.getItem('usuarioNome') || 'Usuário';
  const perfil = localStorage.getItem('usuarioPerfil') || 'Acesso';

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = '/login';
  };

  const todos = ['root', 'gestor', 'lancador', 'leitor'];

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Visão Geral', roles: todos },
    { path: '/notas', icon: FileText, label: 'Notas Fiscais', roles: todos },
    { path: '/obras', icon: Building2, label: 'Obras', roles: todos },
    { path: '/filiais', icon: Store, label: 'Filiais', roles: todos },
    { path: '/clientes', icon: Contact, label: 'Clientes', roles: todos },
    { path: '/fornecedores', icon: Users, label: 'Fornecedores', roles: todos },
    { path: '/usuarios', icon: UserCog, label: 'Usuários', roles: todos },
    { path: '/aprovacoes', icon: ClipboardCheck, label: 'Aprovações', roles: ['root', 'gestor'] },
    { path: '/validar', icon: ShieldCheck, label: 'Validar PDF', roles: todos },
    { path: '/relatorios', icon: PieChart, label: 'Relatórios', roles: todos },
    { path: '/configuracoes', icon: Settings, label: 'Configurações', roles: ['root', 'gestor'] },
  ].filter((item) => item.roles.includes(perfil));

  return (
    <aside 
      className={`relative bg-white border-r border-slate-200 flex flex-col min-h-screen font-body z-20 transition-all duration-300 shrink-0 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Botão flutuante na borda direita para recolher E expandir */}
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        className="absolute -right-3 top-9 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-hidrotec-1 hover:border-hidrotec-2 shadow-sm transition-colors cursor-pointer z-30"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Topo com Logo */}
      <div className={`h-24 flex items-center mb-2 transition-all duration-300 ${collapsed ? 'justify-center px-2' : 'px-8'}`}>
        <Droplets className={`w-8 h-8 text-hidrotec-2 fill-extra shrink-0 ${collapsed ? '' : 'mr-2'}`} strokeWidth={2} />
        {!collapsed && (
          <h1 className="text-2xl font-display font-bold text-hidrotec-1 tracking-tight whitespace-nowrap">
            Hidro<span className="text-hidrotec-2">Pag</span>
          </h1>
        )}
      </div>

      {/* Título da seção */}
      <div className={`mb-4 ${collapsed ? 'px-2 text-center' : 'px-8'}`}>
        <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          {collapsed ? 'Menu' : 'Menu Principal'}
        </p>
      </div>

      {/* Navegação */}
      <nav className={`flex-1 flex flex-col gap-1 ${collapsed ? 'px-3' : 'px-4'}`}>
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center rounded-xl transition-colors text-sm font-medium ${
                collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'
              } ${
                isActive
                  ? "bg-extra/60 text-hidrotec-1"
                  : "text-hidrotec-4 hover:bg-slate-50 hover:text-hidrotec-3"
              }`
            }
          >
            <item.icon size={20} className="shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}

            {/* Tooltip flutuante quando o menu estiver recolhido */}
            {collapsed && (
              <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-md z-50">
                {item.label}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Rodapé do Utilizador / Sair */}
      <div className="p-4 mt-auto border-t border-slate-100">
        <div 
          className={`flex items-center py-3 ${collapsed ? 'justify-center px-0' : 'gap-3 px-4'}`}
          title={collapsed ? `${nome} (${perfil})` : undefined}
        >
          <div className="w-9 h-9 rounded-full bg-extra flex items-center justify-center text-hidrotec-1 font-bold text-sm shrink-0">
            {nome.charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-hidrotec-3 truncate">{nome}</p>
              <p className="text-xs text-hidrotec-4 truncate capitalize">{perfil}</p>
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          title={collapsed ? 'Sair' : undefined}
          className={`w-full flex items-center py-2 mt-2 text-sm font-medium text-red-400 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors cursor-pointer ${
            collapsed ? 'justify-center px-0' : 'gap-3 px-4'
          }`}
        >
          <LogOut size={18} className="shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
}