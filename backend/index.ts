type Env = {
  STATE: KVNamespace;
  W7S_REPOSITORY: string;
  W7S_ENVIRONMENT: string;
};

type SchedulePayload = {
  schedule?: string;
  scheduledTime?: string;
  repository?: string;
  environment?: string;
};

const json = (body: unknown, init: ResponseInit = {}) => {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(body, null, 2), {
    ...init,
    headers
  });
};

const readLastTick = async (env: Env) => {
  const raw = await env.STATE.get("last-schedule-tick");
  return raw ? JSON.parse(raw) : null;
};

const writeScheduleTick = async (request: Request, env: Env) => {
  const payload = await request.json<SchedulePayload>();
  const previous = await readLastTick(env);
  const count = Number.isInteger(previous?.count) ? previous.count + 1 : 1;
  const record = {
    service: "example-schedules",
    status: "processed",
    count,
    receivedAt: new Date().toISOString(),
    repository: env.W7S_REPOSITORY,
    environment: env.W7S_ENVIRONMENT,
    headers: {
      schedule: request.headers.get("x-w7s-schedule"),
      cron: request.headers.get("x-w7s-schedule-cron"),
      time: request.headers.get("x-w7s-schedule-time")
    },
    job: payload
  };

  await env.STATE.put("last-schedule-tick", JSON.stringify(record));
  return json({
    status: "ok",
    count
  });
};

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({
        status: "ok",
        service: "example-schedules",
        repository: env.W7S_REPOSITORY,
        environment: env.W7S_ENVIRONMENT
      });
    }

    if (url.pathname === "/last") {
      return json({
        service: "example-schedules",
        status: "ok",
        last: await readLastTick(env)
      });
    }

    if (url.pathname === "/_w7s/schedules/tick" && request.method === "POST") {
      return writeScheduleTick(request, env);
    }

    if (url.pathname === "/") {
      return json({
        service: "example-schedules",
        status: "ok",
        schedule: "* * * * *",
        consumer: "/_w7s/schedules/tick",
        endpoints: {
          health: "/health",
          last: "/last"
        }
      });
    }

    return json(
      {
        status: "error",
        error: "Not found"
      },
      { status: 404 }
    );
  }
};
