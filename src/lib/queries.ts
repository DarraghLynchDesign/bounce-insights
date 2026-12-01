// GROQ queries. Each projection returns the same shape as the matching seed file in src/data/seed/.
const image = `{ "url": asset->url, "alt": coalesce(alt, ""), "title": title }`;
const clientRef = `{ _id, name, "slug": slug.current, "logo": logo${image}, "industry": industry->{ _id, name, "slug": slug.current } }`;
const testimonial = `{ _id, quote, name, role, "headshot": headshot${image}, "client": client->${clientRef}, isBounceStaff }`;
const quote = `{ text, name, role }`;

export const team = `*[_type == "teamMember" && !(_id in path("drafts.**"))] | order(order asc, name asc){
  _id, name, "slug": slug.current, role, "headshot": headshot${image}, linkedin, x, onExecutiveTeam, onBoard, seniorAdvisor, order
}`;

export const testimonials = `*[_type == "testimonial"] | order(_createdAt desc)${testimonial}`;

export const clients = `*[_type == "client"] | order(name asc)${clientRef}`;

export const industries = `*[_type == "industry"] | order(name asc){ _id, name, "slug": slug.current }`;

export const postCategories = `*[_type == "postCategory"] | order(name asc){ _id, name, "slug": slug.current }`;

export const posts = `*[_type == "post" && type == $type && defined(slug.current)] | order(publishedAt desc){
  _id, type, title, "slug": slug.current, summary,
  "category": category->{ name, "slug": slug.current },
  "author": author->{ name, role, "headshot": headshot${image} },
  "mainImage": mainImage${image},
  "featured": coalesce(featured, false), publishedAt, "updatedAt": coalesce(updatedAt, _updatedAt), body,
  "seo": seo{ title, description, noindex, "ogImage": ogImage${image} }
}`;

export const caseStudies = `*[_type == "caseStudy" && defined(slug.current)] | order(coalesce(order, 999) asc, publishedAt desc){
  _id, title, heading, "slug": slug.current, publishedAt,
  "client": client->${clientRef},
  "heroImage": heroImage${image},
  summary{ heading, body, "quotes": quotes[]${quote} },
  "sections": sections[]{
    ...,
    "quotes": quotes[]${quote},
    "quote": quote${quote},
    "items": items[]{ title, bodyHtml, "quote": quote${quote} },
    "stories": stories[]{ title, body, "quotes": quotes[]${quote}, "image": image${image} },
    "testimonials": testimonials[]->${testimonial}
  },
  next{ heading, body },
  "seo": seo{ title, description, noindex, "ogImage": ogImage${image} }
}`;
