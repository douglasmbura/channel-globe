import vidiqLogo from '@/assets/vidiq.png';
import ballsUpPoster from '@/assets/amazon-prime.jpg';
import houseOfSpiritsPoster from '@/assets/house-of-spirits.jpg';

export const AffiliateButtons = () => {
  return (
    <div className="fixed right-4 bottom-44 z-40 flex flex-col gap-3">
      {/* Amazon Prime Video - Balls Up */}
      <a
        href="https://www.amazon.com/gp/video/detail/B0GRCL6LTP/ref=atv_dp_share_cu_r"
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="flex items-center justify-center w-12 h-12 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background overflow-hidden"
        aria-label="Watch Balls Up on Amazon Prime Video"
      >
        <img
          src={ballsUpPoster}
          alt="Balls Up on Amazon Prime Video"
          className="w-full h-full object-cover"
        />
      </a>

      {/* Amazon Prime Video - House of Spirits */}
      <a
        href="https://www.amazon.com/gp/video/detail/B0GGVRT9J2/ref=atv_dp_share_cu_r"
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="flex items-center justify-center w-12 h-12 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background overflow-hidden"
        aria-label="Watch House of Spirits on Amazon Prime Video"
      >
        <img
          src={houseOfSpiritsPoster}
          alt="House of Spirits on Amazon Prime Video"
          className="w-full h-full object-cover"
        />
      </a>

      {/* VidIQ Button */}
      <a
        href="https://vidiq.com/goviral"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center w-12 h-12 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background overflow-hidden"
        aria-label="VidIQ - YouTube Growth Tool"
      >
        <img
          src={vidiqLogo}
          alt="VidIQ"
          className="w-full h-full object-cover"
        />
      </a>
    </div>
  );
};
