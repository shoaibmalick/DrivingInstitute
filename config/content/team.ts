import { teamMembersSchema } from "../schema/content.schema";

/**
 * Instructor profiles.
 *
 * DELIBERATELY EMPTY. The client confirmed MegaCity does not want an
 * instructors section (specification.md §7), so there is no `/instructors` page
 * and the team block is not rendered anywhere.
 *
 * The file stays rather than being deleted: the kit's team feature and the
 * TeamMember table both still exist, and an absent module would be a build
 * error the next time anything upstream imports it. Empty costs nothing and
 * keeps the merge path clean.
 *
 * Note the site still says "certified instructors" in its copy, which is the
 * client's own claim and stands on its own. It does not depend on this file.
 */
export const team = teamMembersSchema.parse([]);
