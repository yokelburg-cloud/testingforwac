import { Tonight } from "@/components/Tonight";
import { Welcome } from "@/components/Welcome";

/** Both faces are in the page. A script in layout.tsx shows the right one before paint. */
export default function Home() {
  return (
    <>
      <div className="if-new">
        <Welcome />
      </div>
      <div className="if-returning">
        <Tonight />
      </div>
    </>
  );
}
