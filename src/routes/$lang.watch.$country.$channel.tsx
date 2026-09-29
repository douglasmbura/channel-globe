import { createFileRoute } from "@tanstack/react-router";
import WatchChannel from "@/pages/WatchChannel";
import { languages } from "@/i18n/config";
import { getCountryBySlug } from "@/utils/countrySlug";
import { buildLocalizedCopy, resolveCopyLang } from "@/utils/localizedCopy";
import channelManifest from "../../scripts/channel-manifest.json";

const baseUrl = "https://www.cartotv.com";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function resolveChannelName(countrySlug: string, channelSlug: string): string {
  const countries = (channelManifest as { countries: Record<string, string[]> })
    .countries;
  const entry = Object.entries(countries).find(
    ([country]) => slugify(country) === countrySlug,
  );
  return (
    entry?.[1].find((channel) => slugify(channel) === channelSlug) ??
    channelSlug.replace(/-/g, " ")
  );
}

export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  head: ({ params }) => {
    const lang = languages.some((item) => item.code === params.lang)
      ? params.lang
      : "en";
    const country = getCountryBySlug(params.country);
    const countryName = country?.name ?? params.country.replace(/-/g, " ");
    const channelName = resolveChannelName(params.country, params.channel);
    const copy = buildLocalizedCopy({
      lang: resolveCopyLang(lang),
      pageType: "channel",
      seedKey: `watch/${params.country}/${params.channel}`,
      vars: { s: channelName, c: countryName, t: "live TV" },
    });
    const title = copy.title;
    const description = copy.description;
    const path = `/watch/${params.country}/${params.channel}`;
    const canonical = `${baseUrl}/${lang}${path}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "index, follow, max-image-preview:large" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: canonical },
      ],
      links: [
        { rel: "canonical", href: canonical },
        ...languages.map((item) => ({
          rel: "alternate",
          hrefLang: item.code,
          href: `${baseUrl}/${item.code}${path}`,
        })),
        {
          rel: "alternate",
          hrefLang: "x-default",
          href: `${baseUrl}/en${path}`,
        },
      ],
    };
  },
  component: WatchChannel,
});
