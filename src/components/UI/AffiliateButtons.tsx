import vidiqLogo from '@/assets/vidiq.png';
import ballsUpPoster from '@/assets/amazon-prime.jpg';
import houseOfSpiritsPoster from '@/assets/house-of-spirits.jpg';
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
    href: 'https://amzn.to/3RhX84I',
    label: 'Watch Balls Up on Amazon Prime Video',
    tooltip: 'Balls Up — Amazon Prime Video',
    img: ballsUpPoster,
    alt: 'Balls Up on Amazon Prime Video',
  },
  {
    href: 'https://amzn.to/4cOxHQV',
    label: 'Watch House of Spirits on Amazon Prime Video',
    tooltip: 'House of Spirits — Amazon Prime Video',
    img: houseOfSpiritsPoster,
    alt: 'House of Spirits on Amazon Prime Video',
  },
  {
    href: 'https://vidiq.com/goviral',
    label: 'VidIQ - YouTube Growth Tool',
    tooltip: 'VidIQ — YouTube Growth Tool',
    img: vidiqLogo,
    alt: 'VidIQ',
  },
];

export const AffiliateButtons = () => {
  return (
    <TooltipProvider delayDuration={150}>
      <div className="fixed right-4 bottom-44 z-40 flex flex-col gap-3">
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
