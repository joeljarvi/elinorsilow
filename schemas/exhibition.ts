import { defineField, defineType } from "sanity";

export default defineType({
  name: "exhibition",
  title: "Exhibition",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title" },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "year",
      title: "Year",
      type: "string",
    }),
    defineField({
      name: "start_date",
      title: "Start date",
      description: "Optional.",
      type: "date",
    }),
    defineField({
      name: "end_date",
      title: "End date",
      description: "Optional.",
      type: "date",
      // Not before the start date (when both are set).
      validation: (Rule) =>
        Rule.custom((end, ctx) => {
          const start = (ctx.document as { start_date?: string })?.start_date;
          return !end || !start || end >= start
            ? true
            : "The end date can't be before the start date.";
        }),
    }),
    defineField({
      name: "exhibition_type",
      title: "Type",
      type: "string",
      options: {
        list: [
          { title: "Solo", value: "Solo" },
          { title: "Duo", value: "Duo" },
          { title: "Group", value: "Group" },
        ],
      },
    }),
    defineField({
      name: "location",
      title: "Location / Venue",
      type: "string",
    }),
    defineField({
      name: "city",
      title: "City",
      type: "string",
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
    }),
    defineField({
      name: "credits",
      title: "Credits",
      type: "text",
    }),
    defineField({
      name: "images",
      title: "Images",
      type: "array",
      of: [
        {
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({ name: "alt", title: "Alt text", type: "string" }),
            defineField({ name: "caption", title: "Caption", type: "string" }),
            defineField({
              name: "description",
              title: "Description",
              type: "text",
            }),
          ],
        },
      ],
    }),
    defineField({
      name: "related_works",
      title: "Related Works",
      type: "array",
      of: [{ type: "string" }],
      description: "Enter work titles",
    }),
    defineField({
      name: "featured",
      title: "Featured on home page",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "upcoming",
      title: "Upcoming exhibition",
      type: "boolean",
      description: "Switch on if this exhibition hasn't opened yet.",
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "year" },
  },
});
