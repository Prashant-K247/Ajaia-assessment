import StarterKit from "@tiptap/starter-kit";

// StarterKit v3 already ships Underline. Link is off because there's no link UI yet.
export const extensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false })];
