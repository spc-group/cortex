import {
  CheckIcon,
  XMarkIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/solid";

export const ExitStatus = ({ status }: { status?: string }) => {
  switch (status) {
    case "success":
      return (
        <span className="text-success">
          <CheckIcon className="size-4 inline" /> Success
        </span>
      );
      break;
    case "abort":
      return (
        <span className="text-warning">
          <XMarkIcon className="size-4 inline" /> Aborted
        </span>
      );
      break;
    case "fail":
      return (
        <span className="text-error">
          <ExclamationCircleIcon className="size-4 inline" /> Failed
        </span>
      );
      break;
    case null:
    case undefined:
      return (
        <>
          <span className="loading loading-ring loading-sm"></span>
          <span>Pending</span>
        </>
      );
      break;
    default:
      return <span>{status}</span>;
      break;
  }
};
