import { defineArrayMember, defineField, defineType } from "sanity";

// The biography on the Info page — rich text: paragraphs, bold / italic,
// and links (select text, then the link button; tick "Open in a new tab"
// for other sites).
export default defineType({
  name: "biography",
  title: "Biography",
  type: "document",
  fields: [
    // The document's name in the Studio's list.
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      initialValue: "aboutBio",
    }),
    defineField({
      name: "bio",
      title: "Biography",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [{ title: "Normal", value: "normal" }],
          lists: [],
          marks: {
            decorators: [
              { title: "Bold", value: "strong" },
              { title: "Italic", value: "em" },
            ],
            annotations: [
              {
                name: "link",
                title: "Link",
                type: "object",
                fields: [
                  defineField({
                    name: "href",
                    title: "URL",
                    type: "url",
                    description:
                      "A web address (https://…), an email (mailto:…), or a page on this site (/works).",
                    validation: (Rule) =>
                      Rule.uri({
                        allowRelative: true,
                        scheme: ["http", "https", "mailto"],
                      }),
                  }),
                  defineField({
                    name: "blank",
                    title: "Open in a new tab",
                    type: "boolean",
                    initialValue: true,
                  }),
                ],
              },
            ],
          },
        }),
      ],
    }),
  ],
  preview: {
    select: { title: "title" },
    // Named "aboutBio" until a title is set.
    prepare: ({ title }) => ({ title: title || "aboutBio" }),
  },
});
