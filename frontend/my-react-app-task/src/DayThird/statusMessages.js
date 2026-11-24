const STATUS_MESSAGE_KEYS = {
  200: "statusMessages.200",
  201: "statusMessages.201",
  204: "statusMessages.204",
  400: "statusMessages.400",
  401: "statusMessages.401",
  403: "statusMessages.403",
  404: "statusMessages.404",
  422: "statusMessages.422",
  429: "statusMessages.429",
  500: "statusMessages.500",
  503: "statusMessages.503",
};

export function getStatusMessageKey(status) {
  return STATUS_MESSAGE_KEYS[status] ?? "statusMessages.generic";
}
