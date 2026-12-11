/**
 * Cross-cutting infrastructure: error handling, security, API config. No business logic.
 *
 * <p>Modules talk to each other only through public services in their top-level package;
 * anything in a sub-package is internal to the module.
 */
package com.homefixr.backend.common;
