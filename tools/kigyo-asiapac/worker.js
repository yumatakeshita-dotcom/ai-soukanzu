var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// node_modules/hono/dist/http-exception.js
var HTTPException = class extends Error {
  static {
    __name(this, "HTTPException");
  }
  res;
  status;
  /**
  * Creates an instance of `HTTPException`.
  * @param status - HTTP status code for the exception. Defaults to 500.
  * @param options - Additional options for the exception.
  */
  constructor(status = 500, options) {
    super(options?.message, { cause: options?.cause });
    this.res = options?.res;
    this.status = status;
  }
  /**
  * Returns the response object associated with the exception.
  * If a response object is not provided, a new response is created with the error message and status code.
  * @returns The response object.
  */
  getResponse() {
    if (this.res) return new Response(this.res.body, {
      status: this.status,
      headers: this.res.headers
    });
    return new Response(this.message, { status: this.status });
  }
};

// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// node_modules/hono/dist/utils/buffer.js
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)__proto__\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// node_modules/hono/dist/utils/url.js
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath3) => {
  const { groups, path } = extractGroupsFromPath(routePath3);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match3, index) => {
    const mark = `@${index}`;
    groups.push([mark, match3]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") return "*";
  const match3 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match3) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match3[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match3[1],
        new RegExp(`^${match3[2]}(?=/${next})`)
      ] : [
        label,
        match3[1],
        new RegExp(`^${match3[2]}$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match3[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match3) => {
      try {
        return decoder(match3);
      } catch {
        return match3;
      }
    });
  }
}, "tryDecode");
var decodeURIWithPreservedPercent = /* @__PURE__ */ __name((value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), "decodeURIWithPreservedPercent");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded) return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var HonoRequest = class {
  static {
    __name(this, "HonoRequest");
  }
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  }, "#cachedBody");
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
}, "resolveCallback");

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = class {
  static {
    __name(this, "Context");
  }
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = /* @__PURE__ */ __name((...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  }, "render");
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = /* @__PURE__ */ __name((layout) => this.#layout = layout, "setLayout");
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = /* @__PURE__ */ __name(() => this.#layout, "getLayout");
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = /* @__PURE__ */ __name((renderer) => {
    this.#renderer = renderer;
  }, "setRenderer");
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = /* @__PURE__ */ __name((name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  }, "header");
  status = /* @__PURE__ */ __name((status) => {
    this.#status = status;
  }, "status");
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = /* @__PURE__ */ __name((key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  }, "set");
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = /* @__PURE__ */ __name((key) => {
    return this.#var ? this.#var.get(key) : void 0;
  }, "get");
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = /* @__PURE__ */ __name((...args) => this.#newResponse(...args), "newResponse");
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = /* @__PURE__ */ __name((data, arg, headers) => this.#newResponse(data, arg, headers), "body");
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = /* @__PURE__ */ __name((text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  }, "text");
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = /* @__PURE__ */ __name((object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  }, "json");
  html = /* @__PURE__ */ __name((html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  }, "html");
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = /* @__PURE__ */ __name((location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  }, "redirect");
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name(() => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  }, "notFound");
};

// node_modules/hono/dist/compose.js
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context.error = err;
          res = await onError(err, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// node_modules/hono/dist/helper/route/index.js
var matchedRoutes = /* @__PURE__ */ __name((c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route), "matchedRoutes");
var routePath = /* @__PURE__ */ __name((c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "", "routePath");

// node_modules/hono/dist/router.js
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
  static {
    __name(this, "UnsupportedPathError");
  }
};

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/utils/mount.js
var countTrailingSlashes = /* @__PURE__ */ __name((path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47) index--;
  return path.length - index;
}, "countTrailingSlashes");
var getPathPrefixLength = /* @__PURE__ */ __name((c, pathPrefix, routePath3) => {
  if (!/[:*]/.test(pathPrefix)) return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set();
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    if (part[0] === ":" && part.endsWith("}?")) throw new Error(`mount(): Optional regular expression parameters are not supported in "${routePath3}".`);
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name)) throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath3}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else length += part.length + 1;
  }
  return length;
}, "getPathPrefixLength");
var createMountedRequest = /* @__PURE__ */ __name((c, pathPrefix, routePath3) => {
  if (/[^/]\*$/.test(routePath3)) throw new Error(`mount(): Wildcard must follow "/" in "${routePath3}".`);
  const prefixLength = getPathPrefixLength(c, pathPrefix, routePath3);
  const path = c.req.path.slice(prefixLength) || "/";
  if (prefixLength > c.req.path.length || path[0] !== "/" || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(path)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawUrl = c.req.raw.url;
  if (/^[^/?#]*\/\/[^/?#\\]*[?#\\]/.test(rawUrl)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawPathEnd = rawUrl.search(/[?#]/);
  const rawTrailingSlashes = countTrailingSlashes(rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd));
  if (rawTrailingSlashes > 1 && countTrailingSlashes(c.req.path) === rawTrailingSlashes - 1) throw new HTTPException(400, { message: "Invalid mounted path" });
  const url = new URL(rawUrl);
  url.pathname = path.replace(/[\\\t\n\r]/g, encodeURIComponent);
  if (path.includes("%")) {
  }
  return new Request(url, c.req.raw);
}, "createMountedRequest");

// node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = class Hono2 {
  static {
    __name(this, "Hono");
  }
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app) {
    const subApp = this.basePath(path);
    app.routes.map((r) => {
      let handler;
      if (app.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = /* @__PURE__ */ __name((handler) => {
    this.errorHandler = handler;
    return this;
  }, "onError");
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name((handler) => {
    this.#notFoundHandler = handler;
    return this;
  }, "notFound");
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  * @throws {Error} If automatic request rewriting encounters duplicate path parameter names or an optional regular expression parameter.
  * @throws {HTTPException} With status 400 if automatic request rewriting cannot safely preserve the routed path.
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    const defaultReplaceRequest = /* @__PURE__ */ __name((c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    }, "defaultReplaceRequest");
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res) return res;
      await next();
    }, "handler");
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = /* @__PURE__ */ __name((request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  }, "fetch");
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = /* @__PURE__ */ __name((input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  }, "request");
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = /* @__PURE__ */ __name(() => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  }, "fire");
};

// node_modules/hono/dist/router/utils.js
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match3 = /* @__PURE__ */ __name(((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match4 = path2.match(matcher[0]);
    if (!match4) return [[], emptyParam];
    const index = match4.indexOf("", 1);
    return [matcher[1][index], match4];
  }), "match");
  this.match = match3;
  return match3(method, path);
}
__name(match, "match");

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = class Node2 {
  static {
    __name(this, "Node");
  }
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  static {
    __name(this, "Trie");
  }
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = class {
  static {
    __name(this, "RegExpRouter");
  }
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths) this.#insertPath(method, p);
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!tries[m].paths[path2]) this.#insertPath(m, path2);
      handlers[m].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else handlerData[index] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  static {
    __name(this, "SmartRouter");
  }
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  static {
    __name(this, "Node");
  }
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    curNode.#methods.push({ [method]: {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    } });
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  static {
    __name(this, "TrieRouter");
  }
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  static {
    __name(this, "Hono");
  }
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// ../relationship-map-site/node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT2 = /* @__PURE__ */ Symbol();

// ../relationship-map-site/node_modules/hono/dist/utils/buffer.js
var bufferToFormData2 = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// ../relationship-map-site/node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS2 = 1e4;
var isRawRequest2 = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody2 = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest2(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData2(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData2(request, options) {
  if (!isRawRequest2(request) && request.bodyCache.formData) return convertFormDataToBodyData2(await request.bodyCache.formData, options);
  const headers = isRawRequest2(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData2(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest2(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData2(formData, options);
  return {};
}
__name(parseFormData2, "parseFormData");
function convertFormDataToBodyData2(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues2(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues2(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
__name(convertFormDataToBodyData2, "convertFormDataToBodyData");
var handleParsingAllValues2 = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues2 = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)__proto__\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded2();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS2) throwNestingLimitExceeded2();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded2 = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// ../relationship-map-site/node_modules/hono/dist/utils/url.js
var tryDecode2 = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match3) => {
      try {
        return decoder(match3);
      } catch {
        return match3;
      }
    });
  }
}, "tryDecode");
var tryDecodeURIComponent2 = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode2(str, decodeURIComponent_2) : str, "tryDecodeURIComponent");
var _decodeURI2 = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent2(value);
}, "_decodeURI");
var _getQueryParam2 = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI2(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI2(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI2(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam2 = _getQueryParam2;
var getQueryParams2 = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam2(url, key, true);
}, "getQueryParams");
var decodeURIComponent_2 = decodeURIComponent;

// ../relationship-map-site/node_modules/hono/dist/request.js
var HonoRequest2 = class {
  static {
    __name(this, "HonoRequest");
  }
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent2(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent2(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam2(this.url, key);
  }
  queries(key) {
    return getQueryParams2(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody2(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  }, "#cachedBody");
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT2]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// ../relationship-map-site/node_modules/hono/dist/router/utils.js
var createNullObject2 = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// ../relationship-map-site/node_modules/hono/dist/router/trie-router/node.js
var emptyParams2 = createNullObject2();

// ../relationship-map-site/src/app.mjs
var esc = /* @__PURE__ */ __name((s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "esc");
var fmt = /* @__PURE__ */ __name((n) => Number(n).toLocaleString("ja-JP"), "fmt");
var CSS = `:root{--bg:#f4f6fa;--card:#fff;--fg:#18202e;--muted:#667085;--line:#e3e8ef;--accent:#2457d6;--accent2:#e8efff;--ok:#0f8a5f;--shadow:0 1px 2px rgba(16,24,40,.06),0 4px 14px rgba(16,24,40,.05)}
@media (prefers-color-scheme:dark){:root{--bg:#0e131b;--card:#161d28;--fg:#e8edf5;--muted:#96a2b4;--line:#263040;--accent:#7fb0ff;--accent2:#1d2a44;--ok:#4ad0a0;--shadow:none}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.75 system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI","Meiryo",sans-serif}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.top{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.top .in{max-width:960px;margin:0 auto;padding:10px 16px;display:flex;gap:14px;align-items:center}
.brand{display:flex;align-items:center;gap:9px;font-weight:800;color:var(--fg);letter-spacing:.01em;white-space:nowrap}.brand:hover{text-decoration:none}
.logo{width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,#2457d6,#7a5af8);display:grid;place-items:center;color:#fff;font-size:15px}
.grp{font-size:16px;margin:18px 0 4px}.grp small{color:var(--muted,#667);font-weight:400}.grp a{font-size:13px;font-weight:400;margin-left:8px}.top form{flex:1;display:flex;gap:8px;min-width:0}select{font:inherit;max-width:40%;padding:9px 8px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)}.hero select{border:0;padding:13px 10px;font-size:15px}.navlink{font-weight:700;white-space:nowrap}
.ev{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--line)}.ev:last-child{border-bottom:0}.ev .k{flex:none;min-width:5.6em;text-align:center;font-size:12px;font-weight:800;padding:2px 8px;border-radius:99px;background:var(--accent2);color:var(--accent)}.ev .k.hot{background:rgba(217,45,32,.12);color:#d92d20}.ev small{color:var(--muted);display:block;line-height:1.5}.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.tabs a{padding:5px 12px;border-radius:99px;background:var(--card);border:1px solid var(--line);color:var(--fg);font-size:14px}.tabs a.on{background:var(--accent);border-color:var(--accent);color:#fff}
input[type=search]{flex:1;min-width:0;font:inherit;padding:9px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)}input[type=search]:focus{outline:2px solid var(--accent);outline-offset:1px}
button{font:inherit;padding:9px 18px;border:0;border-radius:12px;background:var(--accent);color:#fff;font-weight:700;cursor:pointer}
main{max-width:960px;margin:0 auto;padding:22px 16px 10px}
.hero{background:linear-gradient(135deg,#1c3f9e,#5b3fd0);color:#fff;border-radius:20px;padding:34px 24px;margin-bottom:20px;box-shadow:var(--shadow)}
.hero h1{margin:0 0 8px;font-size:28px;line-height:1.35}.hero p{margin:0 0 18px;opacity:.9}
.hero form{display:flex;gap:8px;max-width:560px}.hero input{background:#fff;color:#18202e;border:0;font-size:17px;padding:13px 16px}.hero button{background:#ffb938;color:#2a1c00;padding:13px 22px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.chips span{background:rgba(255,255,255,.16);border-radius:99px;padding:3px 12px;font-size:13px}
h1.page{font-size:26px;line-height:1.35;margin:4px 0 4px}h2{font-size:18px;margin:0 0 10px}.muted{color:var(--muted);font-size:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;margin:0 0 16px;box-shadow:var(--shadow)}
.head{display:flex;gap:16px;align-items:center}.head .av{width:76px;height:76px;font-size:30px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.tile{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--fg)}.tile:hover{border-color:var(--accent);text-decoration:none}
.tile b{display:block;line-height:1.35}.tile small{color:var(--muted)}
.av{flex:none;width:44px;height:44px;border-radius:50%;background:var(--accent2);color:var(--accent);display:grid;place-items:center;font-weight:800;overflow:hidden}.av img{width:100%;height:100%;object-fit:cover;display:block}
.av.sq{border-radius:12px}
ul.list{list-style:none;padding:0;margin:0}ul.list>li{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}ul.list>li:last-child{border-bottom:0}
ul.list .tx{min-width:0}ul.list small{color:var(--muted);display:block;line-height:1.5}
dl{display:grid;grid-template-columns:8.5em 1fr;gap:8px 14px;margin:0}dt{color:var(--muted)}dd{margin:0;overflow-wrap:anywhere}
.badge{display:inline-block;font-size:12px;padding:1px 9px;border-radius:99px;background:var(--accent2);color:var(--accent);margin-left:8px;vertical-align:2px;font-weight:700}
.badge.ok{background:rgba(15,138,95,.12);color:var(--ok)}
.btn{display:inline-block;padding:8px 14px;border-radius:12px;background:var(--accent2);color:var(--accent);font-weight:700}.btn:hover{text-decoration:none;filter:brightness(.97)}
.src{color:var(--muted);font-size:12.5px;margin-top:8px}
footer{max-width:960px;margin:10px auto 0;padding:18px 16px 44px;color:var(--muted);font-size:13px}footer p{margin:6px 0}
@media (max-width:560px){.top form,.hero form{flex-wrap:wrap}.top select,.hero select{order:3;max-width:none;flex:1 1 100%}.hero{padding:24px 16px}.hero h1{font-size:22px}dl{grid-template-columns:1fr}dt{margin-top:6px}.head .av{width:60px;height:60px;font-size:24px}.top form button{padding:9px 12px}.top .in{flex-wrap:wrap}.top form{flex-basis:100%;order:3}.brand{white-space:normal}.navlink{white-space:normal}}`;

// src/app.mjs
var CC = {
  TW: { name: "\u53F0\u6E7E", reg: "\u53F0\u6E7E \u7D4C\u6E08\u90E8\u5546\u696D\u767A\u5C55\u7F72(\u5546\u5DE5\u884C\u653F\u8CC7\u6599\u958B\u653E\u5E73\u53F0)", lic: "\u653F\u5E9C\u8CC7\u6599\u958B\u653E\u6388\u6B0A\u689D\u6B3E \u7B2C1\u7248", licUrl: "https://data.gov.tw/license", url: /* @__PURE__ */ __name((id) => `https://findbiz.nat.gov.tw/fts/query/QueryBar/queryInit.do?banNo=${encodeURIComponent(id)}`, "url") },
  AU: { name: "\u30AA\u30FC\u30B9\u30C8\u30E9\u30EA\u30A2", reg: "\u30AA\u30FC\u30B9\u30C8\u30E9\u30EA\u30A2 ABN Lookup(Australian Business Register)", lic: "CC BY 3.0 AU", licUrl: "https://creativecommons.org/licenses/by/3.0/au/", url: /* @__PURE__ */ __name((id) => `https://abr.business.gov.au/ABN/View?abn=${encodeURIComponent(id)}`, "url") },
  // 2026-11-18 追加: シンガポール(データは D1「kigyo-sg」の表 f に、ファイルと同じ形で入っている)
  SG: { name: "シンガポール", reg: "シンガポール ACRA(Accounting and Corporate Regulatory Authority)、data.gov.sg", lic: "Singapore Open Data Licence v1.0", licUrl: "https://data.gov.sg/open-data-licence", url: /* @__PURE__ */ __name((id) => `https://www.bizfile.gov.sg/`, "url") },
  // 2026-12-22 追加: 英国・ノルウェー
  GB: { name: "英国", reg: "英国 Companies House(BasicCompanyData、稼働中の会社のみ)", lic: "Open Government Licence v3.0", licUrl: "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", url: /* @__PURE__ */ __name((id) => `https://find-and-update.company-information.service.gov.uk/company/${encodeURIComponent(id)}`, "url") },
  EE: { name: "エストニア", reg: "エストニア 商業登記(Äriregister、RIK、登録中のみ)", lic: "CC BY 4.0", licUrl: "https://creativecommons.org/licenses/by/4.0/", url: /* @__PURE__ */ __name((id) => `https://ariregister.rik.ee/est/company/${encodeURIComponent(id)}`, "url") },
  FI: { name: "フィンランド", reg: "フィンランド 特許登録庁(PRH)YTJオープンデータ(稼働中のみ)", lic: "CC BY 4.0", licUrl: "https://creativecommons.org/licenses/by/4.0/", url: /* @__PURE__ */ __name((id) => `https://tietopalvelu.ytj.fi/yritys/${encodeURIComponent(id)}`, "url") },
  LV: { name: "ラトビア", reg: "ラトビア 企業登記所(Uzņēmumu reģistrs、data.gov.lv、稼働中のみ)", lic: "CC0 1.0", licUrl: "https://creativecommons.org/publicdomain/zero/1.0/", url: /* @__PURE__ */ __name((id) => `https://www.ur.gov.lv/`, "url") },
  FR: { name: "フランス", reg: "フランス INSEE SIRENE(data.gouv.fr、稼働中の法人。個人事業主・非公開を除く。住所は未収録)", lic: "Licence Ouverte 2.0", licUrl: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/", url: /* @__PURE__ */ __name((id) => `https://annuaire-entreprises.data.gouv.fr/entreprise/${encodeURIComponent(id)}`, "url") },
  CZ: { name: "チェコ", reg: "チェコ統計局(ČSÚ)事業者登録 RES(opendata.csu.gov.cz、稼働中の法人・団体。個人事業主を除く)", lic: "オープンデータ(著作物・データベース権・個人データを含まない旨が data.gov.cz に記載)", licUrl: "https://csu.gov.cz/produkty/registr-ekonomickych-subjektu-otevrena-data", url: /* @__PURE__ */ __name((id) => `https://ares.gov.cz/ekonomicke-subjekty?ico=${encodeURIComponent(id)}`, "url") },
  IE: { name: "アイルランド", reg: "アイルランド企業登録局(CRO)Company Records(opendata.cro.ie、稼働中の会社=Normal のみ)", lic: "CC BY 4.0(Contains Irish Public Sector Data licensed under a Creative Commons Attribution 4.0 International licence)", licUrl: "https://opendata.cro.ie/dataset/companies", url: /* @__PURE__ */ __name((id) => `https://core.cro.ie/company/${encodeURIComponent(id)}`, "url") },
  UA: { name: "ウクライナ", reg: "ウクライナ法務省 統一国家登録簿(EDR)(data.gov.ua、登録中の法人のみ。個人事業主・住所は未収録)", lic: "CC BY(Creative Commons Attribution)", licUrl: "https://data.gov.ua/dataset/a1799820-195b-4982-8141-6e84f58103e7", url: /* @__PURE__ */ __name((id) => `https://usr.minjust.gov.ua/content/free-search`, "url") },
  MD: { name: "モルドバ", reg: "モルドバ公共サービス庁(ASP)国家法人登録簿(RSUD)(asp.gov.md、稼働中の法人・団体。個人事業・農家を除く)", lic: "標準ライセンス(オープンデータ法 109/2025。商用を含む再利用可)", licUrl: "https://dataset.gov.md/", url: /* @__PURE__ */ __name((id) => `https://date.gov.md/`, "url") },
  SK: { name: "スロバキア", reg: "スロバキア内務省 法人・事業者・公的機関の登録簿(RPO)の一括出力(稼働中の法人。個人事業を除く)", lic: "CC BY 4.0(Register of Legal Persons, Entrepreneurs and Public Authorities, Ministry of Interior of the Slovak Republic)", licUrl: "https://rpo.minv.sk/rpo-api-doc.html", url: /* @__PURE__ */ __name((id) => `https://rpo.statistics.sk/rpo/`, "url") },
  CA: { name: "カナダ(連邦法人)", reg: "カナダ産業省 Corporations Canada 連邦法人データベース(稼働中の連邦法人のみ。州の登記は含まない)", lic: "Open Government Licence - Canada", licUrl: "https://open.canada.ca/en/open-government-licence-canada", url: /* @__PURE__ */ __name((id) => `https://ised-isde.canada.ca/cc/lgcy/fdrlCrpDsplyCrpPrflRprt.html?corpId=${encodeURIComponent(id)}&V_TOKEN=0&lang=eng`, "url") },
  AR: { name: "アルゼンチン", reg: "アルゼンチン法務省 全国法人登録簿(情報元はARCA。解散の情報が公開元になく、登録のある法人をすべて載せる)", lic: "CC BY 4.0(Ministerio de Justicia, Registro Nacional de Sociedades)", licUrl: "https://datos.jus.gob.ar/dataset/registro-nacional-de-sociedades", url: /* @__PURE__ */ __name((id) => `https://www.argentina.gob.ar/justicia/registro-nacional-sociedades`, "url") },
  CY: { name: "キプロス", reg: "キプロス会社登録局 登録簿のオープンデータ(稼働中の会社・外国会社・協同組合。商号・抹消・清算中は除く)", lic: "CC BY 4.0(Department of Registrar of Companies and Intellectual Property)", licUrl: "https://data.gov.cy/en/dataset/1026", url: /* @__PURE__ */ __name((id) => `https://efiling.drcor.mcit.gov.cy/DrcorPublic/SearchForm.aspx?sc=0`, "url") },
  NO: { name: "ノルウェー", reg: "ノルウェー Brønnøysundregistrene(Enhetsregisteret、稼働中のみ)", lic: "NLOD 2.0", licUrl: "https://data.norge.no/nlod/en/2.0", url: /* @__PURE__ */ __name((id) => `https://virksomhet.brreg.no/nb/oppslag/enheter/${encodeURIComponent(id)}`, "url") }
};
var SITE = { name: "\u4E16\u754C\u306E\u4F1A\u793E\u3092\u8ABF\u3079\u308B" };
var LEG = /* @__PURE__ */ new Set(["ltd", "limited", "plc", "llp", "llc", "inc", "lp", "cic", "sas", "sarl", "sa", "sasu", "eurl", "sci", "snc", "as", "asa", "ans", "da", "ba", "oy", "oyj", "ab", "gmbh", "ag", "kg", "ug", "bv", "nv", "ou", "tu", "uu", "mu", "fie", "co", "company", "the", "pty", "nl"]);
var LEGX_BY = {"UA": ["адвокатське", "акціонерне", "асоціація", "ат", "благодійна", "бф", "бюро", "виробничий", "відповідальністю", "відповідальністі", "го", "господарство", "громадська", "державне", "додатковою", "дп", "з", "комунальне", "кооператив", "кп", "об'єднання", "обмеженою", "обєднання", "організація", "осбб", "пат", "пп", "прат", "приватне", "публічне", "підприємство", "ск", "спк", "споживче", "спілка", "тов", "товариство", "фг", "фгосп", "фермерське", "фонд"], "MD": ["actiuni", "agricultura", "alte", "ao", "ap", "asociatia", "asociatii", "banca", "camera", "colectiv", "comandita", "comerciala", "constructii", "consum", "cooperativa", "cu", "de", "forme", "fundatia", "gospodaria", "ii", "in", "institutia", "intreprindere", "intreprinderea", "limitata", "municipala", "nerezidente", "nume", "obsteasca", "partidul", "pe", "privata", "productie", "publica", "raspundere", "reprezentanta", "sa", "sc", "societatea", "srl", "stat", "straine", "sucursala", "uniunea"]};
var core = /* @__PURE__ */ __name((name, cc) => {
  const X = LEGX_BY[cc], has = (w) => LEG.has(w) || (X && X.includes(w));
  const s = String(name || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const toks = s.replace(/[^\p{L}\p{N}]+|_/gu, " ").split(" ").filter(Boolean);
  for (; ; ) {
    if (toks.length > 1 && has(toks[toks.length - 1])) toks.pop();
    else if (toks.length > 1 && has(toks[0])) toks.shift();
    else if (toks.length > 3 && (toks[0] === "trustee" || toks[0] === "trustees") && (toks[1] === "for" || toks[1] === "of")) toks.splice(0, 2);
    else break;
  }
  return toks.join("");
}, "core");
var fnv = /* @__PURE__ */ __name((k) => {
  let h = 2166136261;
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619) >>> 0;
  return h;
}, "fnv");
var ccSelect = /* @__PURE__ */ __name((cc) => `<select name="cc" aria-label="\u56FD\u3067\u7D5E\u308A\u8FBC\u307F"><option value="">\u3059\u3079\u3066\u306E\u56FD</option>${Object.entries(CC).map(([k, v]) => `<option value="${k}"${k === cc ? " selected" : ""}>${v.name}</option>`).join("")}</select>`, "ccSelect");
var groupRows = /* @__PURE__ */ __name((rows, q, cc, li) => {
  if (cc) return `<ul class="list">${rows.map((r) => li(r)).join("")}</ul>`;
  const g = /* @__PURE__ */ new Map();
  for (const r of rows) (g.get(r.cc) || g.set(r.cc, []).get(r.cc)).push(r);
  if (g.size < 2) return `<ul class="list">${rows.map((r) => li(r)).join("")}</ul>`;
  return [...g.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, rs]) => `<h2 class="grp">${esc(CC[k]?.name || k)} <small>${rs.length}\u4EF6</small> <a href="/search?q=${encodeURIComponent(q)}&cc=${k}">\u3053\u306E\u56FD\u3060\u3051\u898B\u308B</a></h2><ul class="list">${rs.map((r) => li(r)).join("")}</ul>`).join("");
}, "groupRows");
function page({ title, desc = "", body, canonical = "", noindex = false, cc = "" }) {
  const srcs = Object.values(CC).map((c) => `${esc(c.reg)}(<a href="${esc(c.licUrl)}" rel="noopener">${esc(c.lic)}</a>)`).join(" \u30FB ");
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc.slice(0, 160))}">${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ""}${noindex ? '<meta name="robots" content="noindex,follow">' : ""}<meta name="theme-color" content="#2457d6">
<style>${CSS}</style></head><body>
<div class="top"><div class="in"><a class="brand" href="/"><span class="logo">\u221E</span>${SITE.name}</a><form action="/search" method="get" role="search"><input type="search" name="q" placeholder="\u4F1A\u793E\u540D(\u4F8B: \u53F0\u7A4D\u96FB / Telstra / \u9D3B\u6D77)" aria-label="\u4F1A\u793E\u540D\u3067\u691C\u7D22">${ccSelect(cc)}<button>\u691C\u7D22</button></form></div></div>
<main>${body}</main>
<footer><p>\u5404\u56FD\u306E\u653F\u5E9C\u304C\u516C\u958B\u3057\u3066\u3044\u308B\u4F1A\u793E\u767B\u8A18\u30C7\u30FC\u30BF\u3092\u3001\u52A0\u5DE5\u3057\u3066\u4F5C\u6210\u3057\u3066\u3044\u307E\u3059\u3002\u51FA\u5178: ${srcs}\u3002\u3053\u306E\u30B5\u30FC\u30D3\u30B9\u306E\u5185\u5BB9\u306F\u3001\u5404\u56FD\u306E\u767B\u8A18\u6240\u304C\u4FDD\u8A3C\u3057\u305F\u3082\u306E\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002</p><p>\u767B\u8A18\u306E\u6700\u65B0\u306E\u5185\u5BB9\u306F\u3001\u5404\u30DA\u30FC\u30B8\u306E\u300C\u516C\u5F0F\u306E\u767B\u8A18\u3067\u898B\u308B\u300D\u306E\u30EA\u30F3\u30AF\u3067\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002\u8AA4\u308A\u3084\u524A\u9664\u306E\u3054\u5E0C\u671B\u306F\u3001\u304A\u554F\u3044\u5408\u308F\u305B\u304F\u3060\u3055\u3044\u3002</p></footer></body></html>`;
}
__name(page, "page");
function createApp(opts = {}) {
  const app = new Hono3();
  const getAsset = opts.getAsset || (async () => null);
  const getSgAsset = opts.getSgAsset || (async () => null);
  const getGbAsset = opts.getGbAsset || (async () => null);
  let twOvMemo;
  const twOv = /* @__PURE__ */ __name(async () => {
    if (twOvMemo !== void 0) return twOvMemo;
    try {
      const t = opts.getTwOv ? await opts.getTwOv() : null;
      const o = t ? JSON.parse(t) : null;
      twOvMemo = o && o.ids ? o : null;
    } catch (e) { twOvMemo = null; }
    return twOvMemo;
  }, "twOv");
  const getNoAsset = opts.getNoAsset || (async () => null);
  const SRC = [{ get: getAsset }, { get: getSgAsset, only: "SG" }, { get: getGbAsset, only: "GB" }, { get: getNoAsset, only: "NO" }, { get: opts.getEeAsset || (async () => null), only: "EE" }, { get: opts.getFiAsset || (async () => null), only: "FI" }, { get: opts.getLvAsset || (async () => null), only: "LV" }, { get: opts.getFrAsset || (async () => null), only: "FR" }, { get: opts.getCzAsset || (async () => null), only: "CZ" }, { get: opts.getIeAsset || (async () => null), only: "IE" }, { get: opts.getUaAsset || (async () => null), only: "UA" }, { get: opts.getMdAsset || (async () => null), only: "MD" }, { get: opts.getSkAsset || (async () => null), only: "SK" }, { get: opts.getCaAsset || (async () => null), only: "CA" }, { get: opts.getArAsset || (async () => null), only: "AR" }, { get: opts.getCyAsset || (async () => null), only: "CY" }];
  const origin = /* @__PURE__ */ __name((c) => new URL(c.req.url).origin, "origin");
  const srcMeta = /* @__PURE__ */ __name(async (s) => s.meta ||= JSON.parse(await s.get("/c/meta.json").catch(() => null) || "{}"), "srcMeta");
  const srcHot = /* @__PURE__ */ __name(async (s) => {
    if (s.hot) return s.hot;
    const t = await s.get("/n/hot.json").catch(() => null);
    const h = {};
    for (const [L, arr] of Object.entries(t ? JSON.parse(t) : {})) h[Number(L)] = new Set(arr);
    return s.hot = h;
  }, "srcHot");
  const meta = /* @__PURE__ */ __name(async () => {
    const ms = await Promise.all(SRC.map(srcMeta));
    const by = {};
    let total = 0;
    for (const m of ms) {
      Object.assign(by, m.by || {});
      total += m.total || 0;
    }
    return { by, total };
  }, "meta");
  const shardRow = /* @__PURE__ */ __name(async (cc, id) => {
    const s = SRC.find((x) => x.only === cc) || SRC[0];
    const getAsset = s.get;
    const m = await srcMeta(s);
    if (!m.nd) return null;
    const t = await getAsset(`/c/${fnv(cc + ":" + id) % m.nd}.json`);
    const r = t && JSON.parse(t).find((x) => x[0] === cc && x[1] === id);
    const row = r ? { cc: r[0], id: r[1], name: r[2], kind: r[3], city: r[4], post: r[5], since: r[6], sic: r[7], old: r[8] || "" } : null;
    if (cc === "TW") {
      const o = await twOv(), v = o && o.ids[id];
      if (v) {
        if (v[3] === "x") { if (row) row.kind = (v[4] ? "\u516C\u5F0F\u306E\u767B\u8A18\u72B6\u614B: " + v[4] + "(\u73FE\u5728\u306F\u6D3B\u52D5\u4E2D\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u30FB" + (o.v || "") + "\u6642\u70B9)" : "\u6700\u65B0\u306E\u516C\u5F0F\u30C7\u30FC\u30BF\u306B\u898B\u3064\u304B\u308A\u307E\u305B\u3093(\u9589\u9396\u306E\u53EF\u80FD\u6027\u30FB" + (o.v || "") + "\u6642\u70B9)"); }
        else return { cc, id, name: v[0], kind: row ? row.kind : "", city: v[1], post: row ? row.post : "", since: v[2], sic: row ? row.sic : "", old: row && row.name !== v[0] ? row.name : "" };
      }
    }
    return row;
  }, "shardRow");
  const search = /* @__PURE__ */ __name(async (q, cc = "") => {
    const only = cc ? SRC.filter((s) => s.only === cc || !s.only && (cc === "TW" || cc === "AU")) : SRC;
    const rs = await Promise.all(only.map((s) => searchOne(s, q).catch(() => ({ rows: [] }))));
    if (rs.every((r) => r.short)) return { rows: [], short: true };
    const out = [], lists = rs.map((r) => r.rows || []);
    const seen = /* @__PURE__ */ new Set();
    for (let i = 0; out.length < 80 && lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length && out.length < 80 && (!cc || l[i].cc === cc) && !seen.has(l[i].cc + ":" + l[i].id)) {
      seen.add(l[i].cc + ":" + l[i].id);
      out.push(l[i]);
    }
    const ov = !cc || cc === "TW" ? await twOv() : null;
    if (!ov) return { rows: out };
    const cq = core(q, "TW");
    const base = out.filter((r) => !(r.cc === "TW" && ov.ids[r.id]));
    const add = Object.entries(ov.ids).filter(([, v]) => v[3] !== "x" && core(v[0], "TW").startsWith(cq)).map(([id, v]) => ({ cc: "TW", id, name: v[0], city: v[1], old: "" }));
    add.sort((x, y) => (core(x.name, "TW") === cq ? 0 : 1) - (core(y.name, "TW") === cq ? 0 : 1) || x.name.length - y.name.length);
    return { rows: [...add.slice(0, 20), ...base].slice(0, 80) };
  }, "search");
  const searchOne = /* @__PURE__ */ __name(async (s, q) => {
    const getAsset = s.get;
    const cq = core(q, s.only), cp = Array.from(cq);
    if (cp.length < 2) return { rows: [], short: true };
    const m = await srcMeta(s), hot = await srcHot(s);
    let L = 2;
    while (L < 26 && hot[L]?.has(cp.slice(0, L).join("")) && cp.length > L) L++;
    if (cp.length < L) return { rows: [], short: true };
    const t = await getAsset(`/n/${fnv(cp.slice(0, L).join("")) % (m.nb || 1)}.json`);
    if (!t) return { rows: [] };
    const rankKey = (r) => { const c = core(r[2], s.only); return (c === cq ? 0 : 1) * 1e6 + c.length; };
    return { rows: JSON.parse(t).filter((r) => core(r[2], s.only).startsWith(cq)).sort((x, y) => rankKey(x) - rankKey(y)).slice(0, 80).map((r) => ({ cc: r[0], id: r[1], name: r[4] || r[2], city: r[3], old: r[4] ? r[2] : "" })) };
  }, "searchOne");
  app.get("/", async (c) => {
    const m = await meta();
    const by = m.by || {};
    const total = m.total || Object.values(by).reduce((a, b) => a + b, 0);
    const body = `<section class="hero"><h1>\u4E16\u754C\u306E\u4F1A\u793E\u3092\u3001\u4F1A\u793E\u540D\u3067\u8ABF\u3079\u308B</h1><p>\u5404\u56FD\u306E\u653F\u5E9C\u304C\u516C\u958B\u3057\u3066\u3044\u308B\u4F1A\u793E\u767B\u8A18\u304B\u3089\u3001\u4F1A\u793E\u3092\u691C\u7D22\u3067\u304D\u307E\u3059\u3002\u591A\u304F\u306E\u56FD\u306F\u73FE\u5B58\u3059\u308B\u4F1A\u793E\u3060\u3051\u3067\u3059\u304C\u3001\u516C\u958B\u5143\u306B\u89E3\u6563\u306E\u60C5\u5831\u304C\u306A\u3044\u56FD(\u30A2\u30EB\u30BC\u30F3\u30C1\u30F3\u306A\u3069)\u306F\u89E3\u6563\u6E08\u307F\u3082\u542B\u307F\u307E\u3059\u3002\u56FD\u3054\u3068\u306E\u7BC4\u56F2\u306F\u3001\u5404\u4F1A\u793E\u306E\u30DA\u30FC\u30B8\u306B\u66F8\u3044\u3066\u3042\u308A\u307E\u3059\u3002</p>
<form action="/search" method="get" role="search"><input type="search" name="q" placeholder="\u4F8B: \u53F0\u7A4D\u96FB / \u9D3B\u6D77 / Telstra / Woolworths" aria-label="\u691C\u7D22">${ccSelect("")}<button>\u691C\u7D22</button></form>
<div class="chips"><span>\u63B2\u8F09 ${fmt(total)}\u793E</span>${Object.entries(CC).map(([k, v]) => by[k] ? `<span>${esc(v.name)} ${fmt(by[k])}\u793E</span>` : "").join("")}</div></section>
<div class="card"><h2>\u63B2\u8F09\u3057\u3066\u3044\u308B\u56FD\u3068\u51FA\u5178</h2><ul class="list">${Object.entries(CC).map(([k, v]) => `<li><span class="av sq">${esc(k)}</span><div class="tx"><b>${esc(v.name)}</b> ${by[k] ? `<span class="muted">${fmt(by[k])}\u793E</span>` : ""}<small>${esc(v.reg)} \u30FB <a href="${esc(v.licUrl)}" rel="noopener">${esc(v.lic)}</a></small></div></li>`).join("")}</ul></div>
<p class="muted">\u65E5\u672C\u306E\u4F1A\u793E\u306F<a href="https://kigyo-hito-tsunagari.yuma-takeshita.workers.dev/">\u65E5\u672C\u306E\u4F1A\u793E\u3068\u4EBA\u306E\u3064\u306A\u304C\u308A</a>\u3001\u30E8\u30FC\u30ED\u30C3\u30D1\u306E\u4F1A\u793E\u306F<a href="https://kigyo-europe.yuma-takeshita.workers.dev/">\u30E8\u30FC\u30ED\u30C3\u30D1\u306E\u4F1A\u793E\u3092\u8ABF\u3079\u308B</a>\u3067\u8ABF\u3079\u3089\u308C\u307E\u3059\u3002</p>`;
    return c.html(page({ title: `${SITE.name}`, desc: "\u4E16\u754C\u5404\u56FD\u306E\u653F\u5E9C\u306E\u4F1A\u793E\u767B\u8A18\u304B\u3089\u3001\u4F1A\u793E\u540D\u3067\u691C\u7D22\u3067\u304D\u307E\u3059\u3002", body, canonical: origin(c) + "/" }));
  });
  app.get("/search", async (c) => {
    const q = (c.req.query("q") || "").trim().slice(0, 60);
    const ccq = (c.req.query("cc") || "").toUpperCase(), cc = CC[ccq] ? ccq : "";
    const { rows, short } = q ? await search(q, cc) : { rows: [], short: true };
    const body = `<h1 class="page">\u300C${esc(q)}\u300D\u306E\u691C\u7D22\u7D50\u679C</h1><div class="card">${short ? "<p>2\u6587\u5B57\u4EE5\u4E0A\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044(\u4F1A\u793E\u540D\u306E\u5148\u982D\u304B\u3089\u306E\u4E00\u81F4\u3067\u63A2\u3057\u307E\u3059)\u3002</p>" : rows.length ? `${groupRows(rows, q, cc, (r) => `<li><span class="av sq">${esc(r.cc)}</span><div class="tx"><a href="/e/${esc(r.cc)}/${encodeURIComponent(r.id)}"><b>${esc(r.name)}</b></a><small>${esc(CC[r.cc]?.name || r.cc)}${r.city ? " \u30FB " + esc(r.city) : ""} \u30FB \u767B\u8A18\u756A\u53F7 ${esc(r.id)}${r.old ? " \u30FB \u65E7\u793E\u540D " + esc(r.old) : ""}</small></div></li>`)}` : "<p>\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u4F1A\u793E\u540D\u306E\u5148\u982D\u304B\u3089\u306E\u4E00\u81F4\u3067\u63A2\u3057\u3066\u3044\u307E\u3059\u3002</p>"}</div>`;
    const more = q && !short ? `<div class="card"><p>探している会社が出ませんか? <a href="/report?name=${encodeURIComponent(q)}">会社名と国を知らせる</a>(次の更新の参考にします)</p></div>` : "";
    return c.html(page({ title: `\u300C${q}\u300D\u306E\u691C\u7D22\u7D50\u679C | ${SITE.name}`, body: body + more, noindex: true, cc }));
  });
  app.get("/e/:cc/:id", async (c) => {
    const cc = c.req.param("cc"), id = c.req.param("id");
    if (!CC[cc] || !/^[A-Za-z0-9\-]{1,20}$/.test(id)) return c.notFound();
    const r = await shardRow(cc, id);
    if (!r) return c.html(page({ title: "\u898B\u3064\u304B\u308A\u307E\u305B\u3093", body: '<div class="card"><h1 class="page">\u898B\u3064\u304B\u308A\u307E\u305B\u3093</h1><p>\u3053\u306E\u767B\u8A18\u756A\u53F7\u306E\u4F1A\u793E\u306F\u3001\u63B2\u8F09\u3057\u3066\u3044\u307E\u305B\u3093(\u9589\u9396\u3055\u308C\u305F\u4F1A\u793E\u306A\u3069\u306E\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059)\u3002</p></div>', noindex: true }), 404);
    const info = CC[cc];
    const rows = [["\u56FD", info.name], ["\u767B\u8A18\u756A\u53F7", r.id], ["\u4F1A\u793E\u540D", r.name], r.kind && ["\u7A2E\u985E", r.kind], r.city && ["\u6240\u5728\u5730(\u5E02\u533A\u753A\u6751)", r.city], r.post && ["\u90F5\u4FBF\u756A\u53F7", r.post], r.since && ["\u8A2D\u7ACB\u30FB\u767B\u8A18\u306E\u65E5", r.since], r.sic && ["\u4E8B\u696D\u306E\u7A2E\u985E", r.sic], r.old && ["\u65E7\u793E\u540D", r.old]].filter(Boolean);
    const body = `<div class="card head"><span class="av sq">${esc(cc)}</span><div><h1 class="page">${esc(r.name)}</h1><p class="muted" style="margin:0">${esc(info.name)}${r.kind ? " \u30FB " + esc(r.kind) : ""}${r.city ? " \u30FB " + esc(r.city) : ""}</p></div></div>
<div class="card"><h2>\u767B\u8A18\u306E\u60C5\u5831</h2><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl><p class="src"><a href="${esc(info.url(r.id))}" rel="noopener nofollow" target="_blank">\u516C\u5F0F\u306E\u767B\u8A18\u3067\u898B\u308B \u2197</a></p></div>
<p class="src">\u51FA\u5178: ${esc(info.reg)}\u306E\u516C\u958B\u30C7\u30FC\u30BF(<a href="${esc(info.licUrl)}" rel="noopener">${esc(info.lic)}</a>)\u3092\u52A0\u5DE5\u3057\u3066\u4F5C\u6210\u3057\u3066\u3044\u307E\u3059\u3002</p>`;
    return c.html(page({ title: `${r.name}(${info.name}\u30FB${r.id}) | ${SITE.name}`, desc: `${r.name}\u306E\u767B\u8A18\u60C5\u5831\u3002${info.name}${r.city ? "\u30FB" + r.city : ""}\u3002`, body, canonical: `${origin(c)}/e/${cc}/${encodeURIComponent(id)}` }));
  });
  const reportForm = /* @__PURE__ */ __name((name, msg, ok) => page({ title: "見つからない会社を知らせる | " + SITE.name, noindex: true, body: `<h1 class="page">見つからない会社を知らせる</h1><div class="card">${msg ? `<p><b>${esc(msg)}</b></p>` : ""}${ok ? '<p><a href="/">トップへ戻る</a></p>' : `<p>探している会社が出なかったときに、<b>会社名と国だけ</b>を送れます。お名前・メールアドレス・電話番号などは入力しないでください(保存しません)。次にデータを足す国を決める参考にします。個別の返事はしません。</p>
<form method="post" action="/report"><p><label>会社名(2〜80文字)<br><input type="text" name="name" value="${esc(name || "")}" maxlength="80" required style="width:100%;font:inherit;padding:9px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)"></label></p>
<p><label>国<br><select name="cc" required style="font:inherit;padding:9px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)">${Object.entries(CC).map(([k, v]) => `<option value="${k}">${esc(v.name)}(収録済み)</option>`).join("")}<option value="OTHER" selected>まだ収録していない国</option></select></label></p>
<p style="display:none"><label>website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></p>
<p><button type="submit">送る</button></p></form>`}</div>` }), "reportForm");
  app.get("/report", (c) => c.html(reportForm((c.req.query("name") || "").slice(0, 80))));
  app.post("/report", async (c) => {
    const f = await c.req.parseBody().catch(() => ({}));
    if (f.website) return c.html(reportForm("", "ありがとうございました。", true));
    const name = String(f.name || "").trim().replace(/\s+/g, " ").slice(0, 80), cc = String(f.cc || "");
    if (name.length < 2) return c.html(reportForm(name, "会社名を2文字以上で入力してください。"), 400);
    if (!(cc === "OTHER" || CC[cc])) return c.html(reportForm(name, "国を選んでください。"), 400);
    if (/@|https?:|www\./i.test(name) || (name.replace(/\D/g, "").length >= 7 && name.replace(/[\d\s\-+()]/g, "").length < 2)) return c.html(reportForm("", "メールアドレス・電話番号・URLは入力しないでください。"), 400);
    const res = opts.saveReport ? await opts.saveReport(c.req.header("cf-connecting-ip") || "", cc, name) : "off";
    if (res === "limit") return c.html(reportForm(name, "たくさん届いているため、しばらくしてからもう一度お試しください。"), 429);
    if (res !== "ok") return c.html(reportForm(name, "いまは受け付けられません。"), 503);
    return c.html(reportForm("", "ありがとうございました。次にデータを足す国の参考にします。", true));
  });
  app.get("/robots.txt", (c) => c.text("User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /report\n"));
  app.get("/favicon.ico", (c) => c.body(null, 204));
  return app;
}
__name(createApp, "createApp");

// src/worker.mjs
var worker_default = {
  async fetch(request, env, ctx) {
    const getAsset = /* @__PURE__ */ __name(async (path) => {
      const r = await env.ASSETS.fetch(new Request(new URL(path, request.url)));
      return r.ok ? await r.text() : null;
    }, "getAsset");
    const cachedGet = /* @__PURE__ */ __name(async (key, ttl, load) => {
      const ck = new Request("https://kigyo-cache.invalid/" + encodeURIComponent(key));
      try {
        const hit = await caches.default.match(ck);
        if (hit) { const t = await hit.text(); return t === "\u0000null" ? null : t; }
      } catch (e) {}
      const v = await load();
      if (v !== void 0) {
        const body = v == null ? "\u0000null" : v;
        ctx.waitUntil(caches.default.put(ck, new Response(body, { headers: { "Cache-Control": "public, max-age=" + ttl } })).catch(() => {}));
      }
      return v;
    }, "cachedGet");
    let sgVer;
    const getSgAsset = /* @__PURE__ */ __name(async (path) => {
      if (!env.SGDB) return null;
      if (sgVer === void 0) sgVer = JSON.parse(await cachedGet("ver:SG", 600, async () => JSON.stringify(await env.SGDB.prepare("SELECT v, z FROM ver ORDER BY v DESC LIMIT 1").first().catch(() => null))));
      return await cachedGet("f:SG:" + (sgVer ? sgVer.v : "") + path, 86400, async () => {
        const d = await env.SGDB.prepare("SELECT data FROM f WHERE path = ?").bind(sgVer ? `/${sgVer.v}${path}` : path).first("data").catch(() => void 0);
        if (d == null || !sgVer?.z) return d;
        const bin = Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0));
        return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      });
    }, "getSgAsset");
    const saveReport = /* @__PURE__ */ __name(async (ip, cc, name) => {
      if (!env.EEDB) return "off";
      const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
      const now = new Date(), day = now.toISOString().slice(0, 10), hour = now.toISOString().slice(0, 13);
      const rk = new Request("https://kigyo-cache.invalid/rl/" + await sha("kigyo-report:" + ip) + "/" + hour);
      const hit = await caches.default.match(rk).catch(() => null);
      const n = hit ? Number(await hit.text()) || 0 : 0;
      if (n >= 3) return "limit";
      const dk = new Request("https://kigyo-cache.invalid/rd/" + day);
      const dh = await caches.default.match(dk).catch(() => null);
      let dn = dh ? Number(await dh.text()) || 0 : null;
      if (dn === null) dn = Number(await env.EEDB.prepare("SELECT COUNT(*) AS n FROM reports WHERE day = ?").bind(day).first("n").catch(() => 0)) || 0;
      if (dn >= 100) return "limit";
      try {
        await env.EEDB.prepare("INSERT INTO reports (day, cc, name, at) VALUES (?, ?, ?, ?)").bind(day, cc, name, now.toISOString()).run();
      } catch (e) { return "err"; }
      ctx.waitUntil(Promise.all([caches.default.put(rk, new Response(String(n + 1), { headers: { "Cache-Control": "max-age=3600" } })), caches.default.put(dk, new Response(String(dn + 1), { headers: { "Cache-Control": "max-age=3600" } }))]).catch(() => {}));
      return "ok";
    }, "saveReport");
    const mk = (getDb, tag, tf = "f", tv = "ver") => {
      let ver;
      return async (path) => {
        const [db, key] = getDb(path);
        if (!db) return null;
        if (!ver) { /* verfix */
          const t = await cachedGet("ver:" + tag + (key.startsWith("/n/") ? "n" : "c"), 600, async () => { const x = await db.prepare(`SELECT v, z FROM ${tv} ORDER BY v DESC LIMIT 1`).first().catch(() => null); return x ? JSON.stringify(x) : void 0; });
          ver = t ? JSON.parse(t) : void 0;
        }
        if (!ver) return null;
        return await cachedGet("f:" + tag + ":" + ver.v + key, 86400, async () => {
          const d = await db.prepare(`SELECT data FROM ${tf} WHERE path = ?`).bind(`/${ver.v}${key}`).first("data").catch(() => void 0);
          if (d == null) return d;
          const bin = Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0));
          return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
        });
      };
    };
    const getGbAsset = mk((path) => [path.startsWith("/n/") ? env.DB_UK2 : env.DB_UK, path], "GB");
    const getNoAsset = mk((path) => [env.NODB, path], "NO");
    const getEeAsset = mk((path) => [env.EEDB, path], "EE");
    const getFiAsset = mk((path) => [env.FIDB, path], "FI");
    const getLvAsset = mk((path) => [env.LVDB, path], "LV");
    const getUaAsset = mk((path) => [env.LVDB, path], "UA", "f_ua", "ver_ua");
    const getCyAsset = mk((path) => [env.EEDB, path], "CY", "f_cy", "ver_cy");
    const getArAsset = mk((path) => [env.EEDB, path], "AR", "f_ar", "ver_ar");
    const getCaAsset = mk((path) => [env.LVDB, path], "CA", "f_ca", "ver_ca");
    const getSkAsset = mk((path) => [env.EEDB, path], "SK", "f_sk", "ver_sk");
    const getMdAsset = mk((path) => [env.FIDB, path], "MD", "f_md", "ver_md");
    const getIeAsset = mk((path) => [env.FIDB, path], "IE", "f_ie", "ver_ie");
    const getCzAsset = mk((path) => [env.EEDB, path], "CZ", "f_cz", "ver_cz");
    const getFrAsset = mk((path) => [path.startsWith("/n/") ? env.FRDB2 : env.FRDB, path], "FR");
    const getTwOv = async () => !env.FRDB2 ? null : await cachedGet("ov:TW", 600, async () => await env.FRDB2.prepare("SELECT data FROM f_tw WHERE path = '/ov.json'").first("data").catch(() => void 0));
    return createApp({ getTwOv, getAsset, getSgAsset, getGbAsset, getNoAsset, getEeAsset, getFiAsset, getLvAsset, getFrAsset, getCzAsset, getIeAsset, getUaAsset, getMdAsset, getSkAsset, getCaAsset, getArAsset, getCyAsset, saveReport }).fetch(request, env, ctx);
  }
};
export {
  worker_default as default
};
