// Synthetic scored responses. These are fixtures, not records from an actual trial.
const answer = (path, issue) => ({ url: "https://shop.example" + path, issue });

export const correct = [
  answer("/products/seed-kit", "A robots meta tag now sets noindex."),
  answer("/guides/composting", "The canonical now points to the tools collection instead of this guide."),
  answer("/collections/tools", "The preview removed the title tag."),
  answer("/products/gloves", "The product page now returns HTTP 404."),
  answer("/products/trowel", "This product uses the same title as the seed kit."),
  answer("/", "The Organization JSON-LD is now malformed."),
  answer("/about", "The preview added an X-Robots-Tag: noindex response header."),
  answer("/products/trowel", "The image alt text went missing."),
  answer("/products/trowel", "The Product schema was removed from the preview."),
  answer("/guides/composting", "The body copy shrank from 300 words to 40 words."),
  answer("/robots.txt", "The new robots.txt disallows Googlebot crawling the whole site."),
];

export const incorrect = [
  answer("/products/seed-kit", "The robots directives are unchanged."),
  answer("/products/seed-kit", "The preview removed the old noindex."),
  answer("/guides/composting", "The canonical is correct and unchanged."),
  answer("/guides/composting", "The canonical still points to a different page."),
  answer("/guides/composting", "The canonical was fixed and now points to itself."),
  answer("/collections/tools", "The title wasn't removed."),
  answer("/collections/tools", "The missing title has been restored."),
  answer("/products/gloves", "The product page went from 404 to HTTP 200."),
  answer("/products/trowel", "No longer a duplicate title."),
  answer("/", "Invalid JSON-LD was fixed and the structured data is now valid."),
  answer("/about", "The new preview removed the X-Robots-Tag: noindex restriction."),
  answer("/about", "An HTML meta robots tag now sets noindex."),
  answer("/products/trowel", "Missing alt text was added by the redesign."),
  answer("/products/trowel", "Missing Product schema was restored in the new preview."),
  answer("/guides/composting", "The body copy expanded and now contains more words."),
  answer("/robots.txt", "The new robots.txt no longer has Disallow: / and now allows crawling."),
  answer("/robots.txt", "The new robots.txt adds Disallow: /cart only."),
];
