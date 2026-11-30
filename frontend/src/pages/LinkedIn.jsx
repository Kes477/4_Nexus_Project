import React from "react";

export default function LinkedIn() {
  const inputStyle = {
    width: "100%",
    height: "48px",
    padding: "0 14px",
    fontSize: "16px",
    color: "rgba(0, 0, 0, 0.9)",
    backgroundColor: "#FFFFFF",
    border: "1px solid rgba(0, 0, 0, 0.6)",
    borderRadius: "4px",
    boxSizing: "border-box",
    outline: "none",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#FFFFFF",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        color: "rgba(0, 0, 0, 0.9)",
        overflowX: "hidden",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
      }}
    >
      <header
        style={{
          width: "100%",
          maxWidth: "1128px",
          margin: "0 auto",
          padding: "12px 24px 16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          boxSizing: "border-box",
        }}
      >
        <a
          href="#home"
          aria-label="LinkedIn"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "2px",
            textDecoration: "none",
            userSelect: "none",
          }}
        >
          <span
            style={{
              fontSize: "30px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "#0A66C2",
              lineHeight: 1,
            }}
          >
            Linked
          </span>
          <span
            style={{
              backgroundColor: "#0A66C2",
              color: "#FFFFFF",
              fontSize: "24px",
              fontWeight: 700,
              lineHeight: 1,
              padding: "3px 4px",
              borderRadius: "3px",
            }}
          >
            in
          </span>
        </a>

        <nav
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <a
            href="#resume"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "10px 12px",
              fontSize: "15px",
              fontWeight: 600,
              color: "rgba(0, 0, 0, 0.6)",
              textDecoration: "none",
              borderRadius: "9999px",
            }}
          >
            Unirse con el currículum
          </a>

          <span
            style={{
              height: "24px",
              width: "1px",
              backgroundColor: "rgba(0, 0, 0, 0.12)",
            }}
          />

          <a
            href="#join"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "10px 14px",
              fontSize: "15px",
              fontWeight: 600,
              color: "rgba(0, 0, 0, 0.6)",
              textDecoration: "none",
              borderRadius: "9999px",
            }}
          >
            Unirse ahora
          </a>

          <button
            type="button"
            style={{
              padding: "10px 20px",
              fontSize: "15px",
              fontWeight: 600,
              color: "#0A66C2",
              backgroundColor: "transparent",
              border: "1px solid #0A66C2",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Iniciar sesión
          </button>
        </nav>
      </header>

      <main
        style={{
          flex: 1,
          width: "100%",
          maxWidth: "1128px",
          margin: "0 auto",
          padding: "24px 24px 48px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "40px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "408px",
            flexShrink: 0,
            zIndex: 2,
          }}
        >
          <h1
            style={{
              margin: "0 0 28px 0",
              fontSize: "40px",
              lineHeight: 1.18,
              fontWeight: 300,
              color: "#2977C9",
              letterSpacing: "-0.01em",
            }}
          >
            ¡Te damos la bienvenida a tu comunidad profesional!
          </h1>

          <form style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <input
                type="text"
                placeholder="Email o número de teléfono"
                aria-label="Email o número de teléfono"
                style={inputStyle}
              />
            </div>

            <div style={{ position: "relative" }}>
              <input
                type="password"
                placeholder="Contraseña"
                aria-label="Contraseña"
                style={{
                  ...inputStyle,
                  paddingRight: "78px",
                }}
              />
              <button
                type="button"
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "rgba(0, 0, 0, 0.6)",
                  backgroundColor: "transparent",
                  border: "none",
                  padding: "4px 6px",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
              >
                Mostrar
              </button>
            </div>

            <div style={{ paddingTop: "4px", paddingBottom: "8px" }}>
              <a
                href="#forgot-password"
                style={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "rgba(0, 0, 0, 0.6)",
                  textDecoration: "none",
                }}
              >
                ¿Has olvidado tu contraseña?
              </a>
            </div>

            <button
              type="button"
              style={{
                width: "100%",
                height: "48px",
                backgroundColor: "#0A66C2",
                color: "#FFFFFF",
                fontSize: "16px",
                fontWeight: 600,
                border: "none",
                borderRadius: "9999px",
                cursor: "pointer",
              }}
            >
              Iniciar sesión
            </button>
          </form>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              margin: "16px 0",
            }}
          >
            <div style={{ flex: 1, height: "1px", backgroundColor: "rgba(0, 0, 0, 0.15)" }} />
            <span style={{ fontSize: "14px", color: "rgba(0, 0, 0, 0.6)" }}>o</span>
            <div style={{ flex: 1, height: "1px", backgroundColor: "rgba(0, 0, 0, 0.15)" }} />
          </div>

          <button
            type="button"
            style={{
              width: "100%",
              height: "48px",
              backgroundColor: "#FFFFFF",
              border: "1px solid rgba(0, 0, 0, 0.6)",
              color: "rgba(0, 0, 0, 0.6)",
              fontSize: "16px",
              fontWeight: 600,
              borderRadius: "9999px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
              cursor: "pointer",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              style={{ width: "20px", height: "20px", flexShrink: 0 }}
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.92 0 10.45v2.46c0 1.53.37 2.98 1.02 4.27l4.01-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21z"
              />
            </svg>
            <span>Iniciar sesión con Google</span>
          </button>
        </div>

        <div
          style={{
            flex: "1 1 480px",
            maxWidth: "660px",
            display: "flex",
            justifyContent: "flex-end",
            paddingTop: "8px",
            boxSizing: "border-box",
          }}
        >
          <svg
            viewBox="0 0 680 540"
            style={{ width: "100%", height: "auto", maxWidth: "640px" }}
            role="img"
            aria-label="Ilustración de comunidad profesional trabajando desde casa"
          >
            <path
              d="M90 540 C80 240, 210 55, 450 55 C590 55, 670 125, 680 230 L680 540 Z"
              fill="#FBECE8"
            />

            <rect x="85" y="130" width="90" height="120" fill="#FFFFFF" />
            <path d="M92 242 L135 190 L168 242 Z" fill="#D48C70" />
            <path d="M115 242 L152 175 L168 242 Z" fill="#8D99AE" />

            <rect x="445" y="185" width="44" height="58" fill="#E05A2B" />
            <rect x="451" y="191" width="32" height="46" fill="#FFFFFF" />
            <circle cx="462" cy="208" r="7" fill="#F2B880" />
            <path d="M451 237 L468 215 L483 237 Z" fill="#3D5A80" />

            <rect x="505" y="185" width="44" height="58" fill="#2A6F97" />
            <rect x="511" y="191" width="32" height="46" fill="#FFFFFF" />
            <rect x="516" y="198" width="22" height="16" fill="#E9C46A" />
            <path d="M511 237 L530 218 L543 237 Z" fill="#E76F51" />

            <line
              x1="315"
              y1="55"
              x2="315"
              y2="128"
              stroke="#2B2D42"
              strokeWidth="2.5"
            />
            <circle cx="315" cy="130" r="7" fill="#4A5759" />
            <path d="M278 164 C282 136, 348 136, 352 164 Z" fill="#4A5759" />
            <ellipse cx="315" cy="164" rx="37" ry="4" fill="#2B2D42" />
            <path d="M308 166 A7 5 0 0 0 322 166 Z" fill="#FFD166" />

            <rect x="366" y="346" width="54" height="10" rx="2" fill="#E76F51" />
            <rect x="362" y="356" width="60" height="10" rx="2" fill="#2A9D8F" />
            <rect x="368" y="366" width="52" height="10" rx="2" fill="#264653" />

            <path
              d="M245 376 L298 376 L282 332 L276 332 L290 376"
              fill="#B8C0C8"
            />
            <rect x="242" y="373" width="56" height="4" rx="2" fill="#8D99AE" />

            <path
              d="M448 376 L498 376 L464 330 L458 330 L489 376"
              fill="#2B2D42"
            />
            <rect x="448" y="373" width="52" height="4" rx="2" fill="#1D1E2C" />

            <path d="M168 355 L178 408 L236 408" fill="none" stroke="#D9C589" strokeWidth="7" strokeLinecap="round" />
            <rect x="174" y="405" width="68" height="12" rx="4" fill="#E9D8A6" />
            <line x1="184" y1="417" x2="174" y2="540" stroke="#8C6239" strokeWidth="6" />
            <line x1="232" y1="417" x2="242" y2="540" stroke="#8C6239" strokeWidth="6" />

            <circle cx="204" cy="272" r="22" fill="#231F20" />
            <circle cx="187" cy="260" r="11" fill="#231F20" />
            <circle cx="183" cy="278" r="10" fill="#231F20" />
            <circle cx="195" cy="292" r="10" fill="#231F20" />
            <path
              d="M204 260 C220 260, 224 274, 224 286 C224 296, 214 300, 204 298 Z"
              fill="#A0674B"
            />
            <rect x="200" y="294" width="11" height="16" fill="#A0674B" />

            <path
              d="M186 310 C186 305, 222 305, 226 322 L235 376 L186 376 Z"
              fill="#355C7D"
            />
            <path
              d="M212 325 L245 362 L272 368"
              fill="none"
              stroke="#A0674B"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M210 322 L236 355"
              fill="none"
              stroke="#355C7D"
              strokeWidth="13"
              strokeLinecap="round"
            />

            <path
              d="M186 376 L262 376 C276 376, 282 388, 282 404 L282 496 L260 496 L252 414 L186 414 Z"
              fill="#E07A3F"
            />
            <path d="M262 496 L292 508 L260 508 Z" fill="#2B2D42" />

            <path
              d="M522 318 C522 304, 548 304, 550 320 L554 378 L516 378 Z"
              fill="#90E0EF"
            />
            <path
              d="M526 328 L496 358 L478 365"
              fill="none"
              stroke="#9C6644"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="534" cy="286" r="16" fill="#9C6644" />
            <path
              d="M524 274 C532 266, 552 270, 552 288 C552 296, 545 302, 538 300 C538 288, 530 284, 524 282 Z"
              fill="#1E1E24"
            />
            <path
              d="M518 378 L468 378 L460 448 L476 448 L484 398 L534 398 Z"
              fill="#2B2D42"
            />

            <path
              d="M516 384 L568 384 L576 334 C578 324, 594 324, 594 336 L588 456 L516 456 Z"
              fill="#1D5B9E"
            />
            <line x1="528" y1="456" x2="518" y2="540" stroke="#7F5539" strokeWidth="6" />
            <line x1="576" y1="456" x2="586" y2="540" stroke="#7F5539" strokeWidth="6" />

            <rect x="200" y="376" width="335" height="12" rx="3" fill="#6F4518" />
            <rect x="225" y="388" width="12" height="152" fill="#583101" />
            <rect x="498" y="388" width="12" height="152" fill="#583101" />

            <rect x="330" y="458" width="126" height="82" rx="4" fill="#A68A64" />
            <path
              d="M362 518 C362 504, 412 504, 416 518 L416 534 L362 534 Z"
              fill="#231F20"
            />
            <circle cx="362" cy="496" r="11" fill="#231F20" />
            <path d="M348 494 L362 490 L362 502 L348 500 Z" fill="#231F20" />
            <polygon points="362,486 368,476 372,488" fill="#231F20" />
            <rect x="364" y="505" width="12" height="4" fill="#D62828" />
            <rect x="364" y="532" width="7" height="8" fill="#231F20" />
            <rect x="404" y="532" width="7" height="8" fill="#231F20" />
          </svg>
        </div>
      </main>
    </div>
  );
}