import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
import { Plants } from "./Progress";
export default function Overview({ data, go }) {
  return (
    <>
      <div className="flex flex-wrap gap-4 justify-between items-center bg-teal-950 text-white rounded-2xl p-5">
        <div>
          <h2 className="text-lg font-semibold">Today’s study plan</h2>
          <p className="text-teal-100 text-sm">
            {data.plan.pending
              ? "Continue your unfinished review."
              : data.plan.size
                ? "About " + data.plan.size * 2 + " minutes for this batch."
                : "No reviews due. Add a note or practice a concept."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="bg-teal-100 text-teal-950 hover:bg-white">
            <Link href={root + "/today"}>
              {data.plan.due.length} due · Plan my day
            </Link>
          </Button>
          <Button
            asChild
            className="border border-teal-700 bg-transparent text-white hover:bg-teal-900"
          >
            <Link href={root + "/knowledge"}>Add knowledge</Link>
          </Button>
        </div>
      </div>
      <Card className="p-5">
        {" "}
        <Plants
          concepts={data.concepts}
          plan={data.plan}
          select={(id) => go("concepts/" + id)}
        />
      </Card>
    </>
  );
}
