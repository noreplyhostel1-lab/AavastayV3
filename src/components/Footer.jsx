import LogoSection from './LogoSection'

export default function Footer() {
  return (
    <footer className="bg-slate-950 pt-32 pb-16 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-24 mb-32">
          <div className="lg:col-span-4">
            <LogoSection size="md" showTagline={false} className="mb-10" />
            <div className="text-slate-400 text-lg leading-relaxed font-medium mb-12 max-w-sm">
              Revolutionizing student living with premium, verified properties and a seamless booking experience. Built for students, by students.
            </div>
            <div className="flex gap-5">
              {['instagram', 'twitter', 'linkedin', 'facebook'].map(social => (
                <a key={social} href="#" className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-slate-500 hover:bg-orange-600 hover:text-white transition-all duration-500 border border-white/5 group">
                  <i className={`fab fa-${social} text-xl group-hover:scale-110`}></i>
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-12">
            {[
              { title: 'Explore', links: ['Home', 'Tenant Registration'] },
              { title: 'Information', links: ['FAQ', 'Refund Policy'] },
              { title: 'Company', links: ['Our Story', 'Contact'] },
              { title: 'Partners', links: ['Register Property'] }
            ].map(group => (
              <div key={group.title}>
                <h4 className="text-white font-black uppercase tracking-[0.3em] text-[10px] mb-10">{group.title}</h4>
                <ul className="space-y-6">
                  {group.links.map(link => {
                    const getHref = (l) => {
                      if (l === 'Home') return '/';
                      if (l === 'Tenant Registration') return '/tenant-registration';
                      if (l === 'FAQ') return '/faq';
                      if (l === 'Refund Policy') return '/refund-policy';
                      if (l === 'Our Story') return '/aboutus';
                      if (l === 'Contact') return '/contact';
                      if (l === 'Register Property') return '/register';
                      return '#';
                    };
                    return (
                    <li key={link}>
                      <a href={getHref(link)} className="text-slate-500 font-bold text-sm hover:text-orange-600 transition-all uppercase tracking-widest block">{link}</a>
                    </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-16 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-[11px] font-black text-slate-600 uppercase tracking-[0.5em]">© 2026 AAVASTAY PLATFORMS. ALL RIGHTS RESERVED.</div>
          <div className="flex items-center gap-10">
            <a href="/privacy" className="text-[11px] font-black text-slate-600 hover:text-orange-600 uppercase tracking-widest transition-colors">Privacy</a>
            <a href="/terms" className="text-[11px] font-black text-slate-600 hover:text-orange-600 uppercase tracking-widest transition-colors">Terms</a>
            <a href="#" className="text-[11px] font-black text-slate-600 hover:text-orange-600 uppercase tracking-widest transition-colors">Cookies</a>
            <div className="flex items-center gap-2.5 bg-orange-600/10 px-4 py-2 rounded-full">
              <span className="w-2 h-2 bg-orange-600 rounded-full animate-pulse" />
              <div className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Network Live</div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
