import { Spinner } from "@/components/ui/spinner";
export default function Loading() {
  return (
    <div role="status" className="p-8 flex justify-center">
      <Spinner className="size-6" />
    </div>
  );
}
