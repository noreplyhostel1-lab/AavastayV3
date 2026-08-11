import { Link } from 'react-router-dom'
import { Instagram, Twitter, Linkedin, Facebook } from 'lucide-react'
import LogoSection from './LogoSection'

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-100 pt-20 pb-10 overflow-hidden relative">
      {/* Giant Outlined Text Background */}
      <div className="absolute bottom-0 left-0 w-full flex justify-center pointer-events-none select-none opacity-40 translate-y-[25%] z-0">
        <span 
          className="text-[18vw] xl:text-[15vw] font-black tracking-normal leading-none text-transparent"
          style={{ WebkitTextStroke: '1.5px #ea580c' }}
        >
          AAVASTAY
        </span>
      </div>

      <div className="max-w-[1200px] mx-auto px-6 sm:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-8 mb-20">
          
          {/* Brand Column */}
          <div className="lg:col-span-5 pr-0 lg:pr-12">
            <div className="mb-8">
              <LogoSection size="md" showTagline={false} />
            </div>
            <p className="text-slate-500 text-base leading-relaxed font-medium mb-10 max-w-sm">
              The easiest way to discover, book, and manage your campus accommodation. Built exclusively for students.
            </p>
            <div className="flex gap-4">
              {[
                { icon: Instagram, href: '#' },
                { icon: Twitter, href: '#' },
                { icon: Linkedin, href: '#' },
                { icon: Facebook, href: '#' }
              ].map((social, idx) => (
                <a key={idx} href={social.href} className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-900 hover:text-white transition-all duration-300 border border-slate-100 shadow-sm group">
                  <social.icon size={20} strokeWidth={2.5} className="group-hover:scale-110 transition-transform" />
                </a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 md:grid-cols-4 gap-10">
            {[
              { title: 'Explore', links: [{ name: 'Home', to: '/' }, { name: 'Tenant Registration', to: '/tenant-registration' }] },
              { title: 'Information', links: [{ name: 'FAQ', to: '/faq' }, { name: 'Refund Policy', to: '/refund-policy' }] },
              { title: 'Company', links: [{ name: 'Our Story', to: '/aboutus' }, { name: 'Contact', to: '/contact' }] },
              { title: 'Partners', links: [{ name: 'Register Property', to: '/register' }] }
            ].map(group => (
              <div key={group.title}>
                <h4 className="text-slate-900 font-bold text-sm tracking-wide mb-6">{group.title}</h4>
                <ul className="space-y-4">
                  {group.links.map(link => (
                    <li key={link.name}>
                      <Link to={link.to} className="text-slate-500 font-medium text-sm hover:text-orange-600 transition-colors">
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar Content */}
        <div className="w-full pt-8 mt-12 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6 pb-4">
          <div className="text-sm font-medium text-slate-500">
            © {currentYear} Aavastay. All rights reserved.
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-6 md:gap-8">
            <Link to="/privacy" className="text-sm font-medium text-slate-500 hover:text-orange-600 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-sm font-medium text-slate-500 hover:text-orange-600 transition-colors">Terms of Service</Link>
            <Link to="#" className="text-sm font-medium text-slate-500 hover:text-orange-600 transition-colors">Cookie Settings</Link>
            
            <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <div className="text-xs font-bold text-emerald-700">All Systems Operational</div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
