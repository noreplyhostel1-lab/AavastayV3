
export default function LogoSection({
  size = 'md',
  showTagline = false,
  onLogoClick = null,
  className = '',
  extraContent = null
}) {
  const sizeConfig = {
    sm: {
      logoContainer: 'w-10 h-10',
      title: 'text-xl',
      tagline: 'text-[9px]'
    },
    md: {
      logoContainer: 'w-14 h-14',
      title: 'text-3xl',
      tagline: 'text-[10px]'
    },
    lg: {
      logoContainer: 'w-20 h-20',
      title: 'text-4xl',
      tagline: 'text-[11px]'
    },
    xl: {
      logoContainer: 'w-[60px] h-[60px]',
      title: 'text-4xl',
      tagline: 'text-[12px]'
    }
  }

  const config = sizeConfig[size] || sizeConfig.md

  const handleClick = () => {
    if (onLogoClick) {
      onLogoClick()
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div
      className={`flex items-center gap-2 sm:gap-4 group cursor-pointer ${className}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleClick()
        }
      }}
    >
      {/* Logo Image - Single Source of Truth */}
      <div className={`${config.logoContainer} sm:${config.logoContainer} max-sm:w-8 max-sm:h-8 flex items-center justify-center p-0 rounded-full overflow-hidden shrink-0`}>
        <img
          src="/assets/logo.svg"
          alt="Aavastay Logo"
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      {/* Text Section */}
      <div>
        <h2 className={`${config.title} sm:${config.title} max-sm:text-lg font-[1000] tracking-tighter text-slate-900 dark:text-white leading-none uppercase transition-colors`}>
          AAVASTAY
        </h2>
        {showTagline && (
          <div className={`${config.tagline} font-black tracking-[0.4em] text-orange-600 uppercase mt-1`}>
            Hostel Management
          </div>
        )}
        {extraContent}
      </div>
    </div>
  )
}
