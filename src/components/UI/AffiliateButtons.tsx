import tubebuddyLogo from '@/assets/tubebuddy.png.asset.json';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

type AffiliateLink = {
  href: string;
  label: string;
  tooltip: string;
  img: string;
  alt: string;
};

const links: AffiliateLink[] = [
  {
    href: 'https://www.tubebuddy.com/pricing?a=specialgrowth',
    label: 'TubeBuddy - YouTube Growth Tool',
    tooltip: 'TubeBuddy — YouTube Growth Tool',
    img: `https://globe-channels-bloom.lovable.app${tubebuddyLogo.url}`,
    alt: 'TubeBuddy',
  },
];

export const AffiliateButtons = () => {
  return (
    <TooltipProvider delayDuration={150}>
      <div className="absolute right-4 bottom-44 z-40 flex flex-col gap-3">
        {links.map((link) => (
          <Tooltip key={link.href}>
            <TooltipTrigger asChild>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex items-center justify-center w-12 h-12 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background overflow-hidden"
                aria-label={link.label}
              >
                <img
                  src={link.img}
                  alt={link.alt}
                  className="w-full h-full object-cover"
                />
              </a>
            </TooltipTrigger>
            <TooltipContent side="left" sideOffset={8}>
              {link.tooltip}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
};
