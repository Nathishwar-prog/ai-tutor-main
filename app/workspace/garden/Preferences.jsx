import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
export default function Preferences({ data, run }) {
  return (
    <>
      {" "}
      <Card id="preferences" className="p-5">
        <details open>
          <summary className="cursor-pointer font-semibold">
            Study preferences
          </summary>
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                "preferences",
                {
                  paused: f.has("paused"),
                  study_days: f.getAll("day").map(Number),
                  focus: f.getAll("focus"),
                  zone: f.get("zone"),
                  minutes: Number(f.get("minutes")),
                  study_time: f.get("study_time"),
                  weekly_goal: Number(f.get("weekly_goal")),
                  email_reminders: f.has("email_reminders"),
                  reminders: f.has("reminders"),
                },
                null,
                "Preferences saved",
              );
            }}
          >
            <label>
              Time zone
              <select
                className="block w-full rounded-md border bg-background p-2"
                name="zone"
                defaultValue={data.prefs.zone}
              >
                {[
                  ...new Set([
                    "UTC",
                    data.prefs.zone,
                    "Asia/Kolkata",
                    ...Intl.supportedValuesOf("timeZone"),
                  ]),
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Daily minutes
              <Input
                type="number"
                name="minutes"
                min={2}
                max={120}
                required
                defaultValue={data.prefs.minutes}
              />
            </label>
            <label>
              Weekly review goal
              <Input
                type="number"
                name="weekly_goal"
                min={1}
                max={100}
                required
                defaultValue={data.prefs.weekly_goal}
              />
            </label>
            <label>
              Study time
              <Input
                type="time"
                name="study_time"
                required
                defaultValue={data.prefs.study_time}
              />
            </label>
            <label>
              <input
                type="checkbox"
                name="reminders"
                defaultChecked={data.prefs.reminders}
              />{" "}
              In-app reminders
            </label>
            <label>
              <input
                type="checkbox"
                name="email_reminders"
                defaultChecked={data.prefs.email_reminders}
              />{" "}
              Email reminders when delivery is enabled (owner testing only)
            </label>
            <fieldset className="sm:col-span-2">
              <legend>Study days</legend>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (name, i) => (
                  <label key={name} className="inline-flex gap-2 p-2">
                    <input
                      type="checkbox"
                      name="day"
                      value={i}
                      defaultChecked={data.prefs.study_days.includes(i)}
                    />
                    {name}
                  </label>
                ),
              )}
            </fieldset>
            <fieldset className="sm:col-span-2">
              <legend>Focus subjects</legend>
              {data.subjects
                .filter((x) => !x.archived)
                .map((s) => (
                  <label className="inline-flex gap-2 p-2" key={s.id}>
                    <input
                      type="checkbox"
                      name="focus"
                      value={s.id}
                      defaultChecked={data.prefs.focus.includes(s.id)}
                    />
                    {s.name}
                  </label>
                ))}
              <p className="text-sm text-muted-foreground">
                Leave empty to study all subjects equally.
              </p>
            </fieldset>
            <label>
              <input
                name="paused"
                type="checkbox"
                defaultChecked={data.prefs.paused}
              />{" "}
              Pause daily plans and reminders
            </label>
            <Button>Save preferences</Button>
          </form>
        </details>
      </Card>
      <Card className="p-5 space-y-3">
        <h2 className="text-xl font-semibold">Recommendation controls</h2>
        <p>
          Today uses your available time, focus subjects, upcoming goals, due
          dates and recent mistakes. Your choices below apply for seven days.
          They affect future plan suggestions only. Scores, started work and
          completed tasks stay intact.
        </p>
        <p>
          Not relevant hides topic practice and projects. Too easy lowers
          priority. Too difficult moves the topic up. Open Today to see the
          change.
        </p>
        {!data.concepts.length && <p>Add a concept to customize practice.</p>}
        {data.concepts.map((c) => {
          const pref = data.choices.find((x) => x.concept === c.id);
          return (
            <form
              className="flex flex-wrap gap-2 items-center border-t py-3"
              key={c.id + (pref?.feedback || "")}
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  "choose",
                  {
                    concept: c.id,
                    feedback: new FormData(e.currentTarget).get("feedback"),
                  },
                  null,
                  "Choice saved. Open Today for your updated plan.",
                );
              }}
            >
              <label>
                {c.name}{" "}
                <select
                  className="bg-background border p-2 rounded-lg"
                  name="feedback"
                  defaultValue={pref?.feedback || "restore"}
                >
                  <option value="restore">Standard priority</option>
                  <option value="irrelevant">Not relevant</option>
                  <option value="easy">Too easy</option>
                  <option value="hard">Too difficult</option>
                </select>
              </label>
              <Button variant="outline">Apply choice</Button>
              {pref && (
                <>
                  <span>Until {pref.until_day}</span>
                  <Button
                    type="button"
                    onClick={() =>
                      run(
                        "choose",
                        { concept: c.id, feedback: "restore" },
                        null,
                        "Standard priority restored",
                      )
                    }
                  >
                    Restore topic
                  </Button>
                </>
              )}
            </form>
          );
        })}
      </Card>
      <Card className="p-5 space-y-3">
        <h2 className="text-xl font-semibold">Your learning records</h2>
        <p>
          JSON includes your note versions, concepts, connections, answers,
          mistakes, reviews, goals, activities, recall and project work. CSV
          contains notes. Original files, credentials and answer keys are
          excluded.
        </p>
        <a
          className="inline-flex items-center mr-4 py-2 underline text-primary"
          download
          href="/api/garden?export=json"
        >
          Download JSON
        </a>
        <a
          className="inline-flex items-center mr-4 py-2 underline text-primary"
          download
          href="/api/garden?export=csv"
        >
          Download notes CSV
        </a>
      </Card>
    </>
  );
}
