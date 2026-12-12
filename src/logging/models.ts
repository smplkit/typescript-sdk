// SPDX-License-Identifier: MIT

/**
 * Logger / LogGroup active-record models.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { LogLevel, LoggerEnvironment, convertLoggerEnvironments } from "./types.js";

/** @internal */
export interface LoggerModelClient {
  _saveLogger(logger: Logger): Promise<Logger>;
  delete(id: string): Promise<void>;
}

/** @internal */
export interface LogGroupModelClient {
  _createGroup(group: LogGroup): Promise<LogGroup>;
  _updateGroup(group: LogGroup): Promise<LogGroup>;
  delete(id: string): Promise<void>;
}

/**
 * SDK model for a logger resource.
 *
 * Modify properties locally, then call {@link save} to persist.
 */
export class Logger {
  id: string | null;
  name: string;
  level: LogLevel | null;
  group: string | null;
  managed: boolean | null;
  sources: Array<Record<string, any>>;
  createdAt: string | null;
  updatedAt: string | null;

  /** @internal */
  protected _environments: Record<string, LoggerEnvironment>;

  /** @internal */
  readonly _client: LoggerModelClient | null;

  /** @internal */
  constructor(
    client: LoggerModelClient | null,
    fields: {
      id: string | null;
      name: string;
      level?: LogLevel | null;
      group?: string | null;
      managed?: boolean | null;
      sources?: Array<Record<string, any>>;
      environments?: Record<string, unknown> | null;
      createdAt?: string | null;
      updatedAt?: string | null;
    },
  ) {
    this._client = client;
    this.id = fields.id;
    this.name = fields.name;
    this.level = fields.level ?? null;
    this.group = fields.group ?? null;
    this.managed = fields.managed ?? null;
    this.sources = fields.sources ?? [];
    this._environments = convertLoggerEnvironments(fields.environments);
    this.createdAt = fields.createdAt ?? null;
    this.updatedAt = fields.updatedAt ?? null;
  }

  /**
   * Read-only view of per-environment level overrides.
   *
   * Mutate via {@link setLevel} / {@link clearLevel} /
   * {@link clearAllEnvironmentLevels} (with `environment` option).
   */
  get environments(): Record<string, LoggerEnvironment> {
    return { ...this._environments };
  }

  /** @internal — direct typed environments dict for serialization. */
  get _environmentsDirect(): Record<string, LoggerEnvironment> {
    return this._environments;
  }

  /**
   * Persist this logger to the server (create or update).
   *
   * @throws {@link Error} If this logger was constructed without a client.
   */
  async save(): Promise<void> {
    if (this._client === null) {
      throw new Error("Logger was constructed without a client; cannot save");
    }
    const updated = await this._client._saveLogger(this);
    this._apply(updated);
  }

  /**
   * Delete this logger from the server.
   *
   * @throws {@link Error} If this logger was constructed without a client or id.
   */
  async delete(): Promise<void> {
    if (this._client === null || this.id === null) {
      throw new Error("Logger was constructed without a client or id; cannot delete");
    }
    await this._client.delete(this.id);
  }

  /**
   * Set the log level.
   *
   * With `environment` undefined (the default), sets the base log level used
   * when no environment-specific override applies. With `environment`, sets
   * the per-environment override.
   *
   * Changes are local until you call {@link save}.
   *
   * @param level - The log level to apply.
   * @param options - Level options.
   * @param options.environment - When given, set the override for that
   *   environment only. When omitted, set the base level.
   */
  setLevel(level: LogLevel, options: { environment?: string } = {}): void {
    if (options.environment === undefined) {
      this.level = level;
    } else {
      this._environments[options.environment] = new LoggerEnvironment({ level });
    }
  }

  /**
   * Remove a log level.
   *
   * With `environment` undefined (the default), removes the base log level
   * (the logger then inherits from its group / dot-notation ancestor /
   * system default). With `environment`, removes the per-environment override
   * only.
   *
   * Changes are local until you call {@link save}.
   *
   * @param options - Level options.
   * @param options.environment - When given, remove the override for that
   *   environment only. When omitted, remove the base level.
   */
  clearLevel(options: { environment?: string } = {}): void {
    if (options.environment === undefined) {
      this.level = null;
    } else {
      delete this._environments[options.environment];
    }
  }

  /** Remove all per-environment level overrides. */
  clearAllEnvironmentLevels(): void {
    this._environments = {};
  }

  /** Copy all properties from other into self. @internal */
  _apply(other: Logger): void {
    this.id = other.id;
    this.name = other.name;
    this.level = other.level;
    this.group = other.group;
    this.managed = other.managed;
    this.sources = other.sources;
    this._environments = { ...other._environments };
    this.createdAt = other.createdAt;
    this.updatedAt = other.updatedAt;
  }

  toString(): string {
    return `Logger(id=${this.id}, name=${this.name})`;
  }
}

/**
 * SDK model for a log group resource.
 */
export class LogGroup {
  id: string | null;
  name: string;
  level: LogLevel | null;
  group: string | null;
  createdAt: string | null;
  updatedAt: string | null;

  /** @internal */
  protected _environments: Record<string, LoggerEnvironment>;

  /** @internal */
  readonly _client: LogGroupModelClient | null;

  /** @internal */
  constructor(
    client: LogGroupModelClient | null,
    fields: {
      id: string | null;
      name: string;
      level?: LogLevel | null;
      group?: string | null;
      environments?: Record<string, unknown> | null;
      createdAt?: string | null;
      updatedAt?: string | null;
    },
  ) {
    this._client = client;
    this.id = fields.id;
    this.name = fields.name;
    this.level = fields.level ?? null;
    this.group = fields.group ?? null;
    this._environments = convertLoggerEnvironments(fields.environments);
    this.createdAt = fields.createdAt ?? null;
    this.updatedAt = fields.updatedAt ?? null;
  }

  /**
   * Read-only view of per-environment level overrides.
   *
   * Mutate via {@link setLevel} / {@link clearLevel} /
   * {@link clearAllEnvironmentLevels} (with `environment` option).
   */
  get environments(): Record<string, LoggerEnvironment> {
    return { ...this._environments };
  }

  /** @internal */
  get _environmentsDirect(): Record<string, LoggerEnvironment> {
    return this._environments;
  }

  /**
   * Persist this group to the server (create or update).
   *
   * @throws {@link Error} If this group was constructed without a client.
   */
  async save(): Promise<void> {
    if (this._client === null) {
      throw new Error("LogGroup was constructed without a client; cannot save");
    }
    if (this.createdAt === null) {
      // New group — POST /api/v1/log_groups. The {id} PUT endpoint
      // returns 404 for non-existent ids; PUT is update-only on the server.
      const created = await this._client._createGroup(this);
      this._apply(created);
    } else {
      const updated = await this._client._updateGroup(this);
      this._apply(updated);
    }
  }

  /**
   * Delete this group from the server.
   *
   * @throws {@link Error} If this group was constructed without a client or id.
   */
  async delete(): Promise<void> {
    if (this._client === null || this.id === null) {
      throw new Error("LogGroup was constructed without a client or id; cannot delete");
    }
    await this._client.delete(this.id);
  }

  /**
   * Set the log level.
   *
   * With `environment` undefined (the default), sets the base log level used
   * when no environment-specific override applies. With `environment`, sets
   * the per-environment override.
   *
   * Changes are local until you call {@link save}.
   *
   * @param level - The log level to apply.
   * @param options - Level options.
   * @param options.environment - When given, set the override for that
   *   environment only. When omitted, set the base level.
   */
  setLevel(level: LogLevel, options: { environment?: string } = {}): void {
    if (options.environment === undefined) {
      this.level = level;
    } else {
      this._environments[options.environment] = new LoggerEnvironment({ level });
    }
  }

  /**
   * Remove a log level.
   *
   * With `environment` undefined (the default), removes the base log level
   * (the logger then inherits from its group / dot-notation ancestor /
   * system default). With `environment`, removes the per-environment override
   * only.
   *
   * Changes are local until you call {@link save}.
   *
   * @param options - Level options.
   * @param options.environment - When given, remove the override for that
   *   environment only. When omitted, remove the base level.
   */
  clearLevel(options: { environment?: string } = {}): void {
    if (options.environment === undefined) {
      this.level = null;
    } else {
      delete this._environments[options.environment];
    }
  }

  /** Remove all per-environment level overrides. */
  clearAllEnvironmentLevels(): void {
    this._environments = {};
  }

  /** Copy all properties from other into self. @internal */
  _apply(other: LogGroup): void {
    this.id = other.id;
    this.name = other.name;
    this.level = other.level;
    this.group = other.group;
    this._environments = { ...other._environments };
    this.createdAt = other.createdAt;
    this.updatedAt = other.updatedAt;
  }

  toString(): string {
    return `LogGroup(id=${this.id}, name=${this.name})`;
  }
}
