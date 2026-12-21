import StateMessage from "./StateMessage";

type NoProductFoundProps = {
  /** Link that clears search/filters for the current shop. */
  resetHref?: string;
};

const NoProductFound = ({ resetHref = "/shops" }: NoProductFoundProps) => {
  return (
    <StateMessage
      className="mt-6"
      title="No products found"
      description="Try a different search term or remove some filters."
      action={{ label: "Clear search and filters", href: resetHref }}
    />
  );
};

export default NoProductFound;
