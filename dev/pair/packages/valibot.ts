// What pairbell takes of valibot. spot's build.ts, run as `bun packages/build.ts pair` in dev/spot,
// bundles these alone, and gives the bundle types of these names alone, so that the type checker
// refuses a name that the bundle lacks. valibot installs with spot's page, whose lock holds its version.
export {
  array,
  integer,
  minValue,
  nonEmpty,
  nullable,
  number,
  object,
  picklist,
  pipe,
  safeParse,
  string,
  type GenericSchema,
  type InferOutput,
} from "../../spot/node_modules/valibot";
