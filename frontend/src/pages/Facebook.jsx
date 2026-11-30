import React from "react";

export default function Facebook() {
  const languages = [
    "Español",
    "English (US)",
    "Français (France)",
    "Português (Brasil)",
    "Italiano",
    "Deutsch",
    "العربية",
    "हिन्दी",
    "中文(简体)",
    "日本語",
  ];

  const footerLinks = [
    "Registrarte",
    "Iniciar sesión",
    "Messenger",
    "Facebook Lite",
    "Video",
    "Lugares",
    "Juegos",
    "Marketplace",
    "Meta Pay",
    "Meta Store",
    "Meta Quest",
    "Ray-Ban Meta",
    "Meta AI",
    "Instagram",
    "Threads",
    "Recaudaciones de fondos",
    "Servicios",
    "Centro de información de votación",
    "Política de privacidad",
    "Centro de privacidad",
    "Grupos",
    "Información",
    "Crear anuncio",
    "Crear página",
    "Desarrolladores",
    "Empleo",
    "Cookies",
    "Opciones de anuncios",
    "Condiciones",
    "Ayuda",
  ];

  const inputStyle = {
    width: "100%",
    height: "52px",
    padding: "0 16px",
    fontSize: "17px",
    color: "#1D2129",
    backgroundColor: "#FFFFFF",
    border: "1px solid #DDDFE2",
    borderRadius: "6px",
    boxSizing: "border-box",
    outline: "none",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#F0F2F5",
        fontFamily: "Helvetica, Arial, sans-serif",
        color: "#1C1E21",
      }}
    >
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 16px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "980px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "32px",
          }}
        >
          <div
            style={{
              flex: "1 1 420px",
              maxWidth: "540px",
              paddingTop: "48px",
            }}
          >
            <h1
              style={{
                margin: 0,
                fontSize: "58px",
                fontWeight: 700,
                letterSpacing: "-0.04em",
                lineHeight: 1,
                color: "#1877F2",
                userSelect: "none",
              }}
            >
              facebook
            </h1>
            <p
              style={{
                margin: "14px 0 0 0",
                fontSize: "26px",
                lineHeight: 1.25,
                fontWeight: 400,
                color: "#1C1E21",
              }}
            >
              Facebook te ayuda a comunicarte y compartir con las personas que forman parte de tu vida.
            </p>
          </div>

          <div
            style={{
              width: "100%",
              maxWidth: "396px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                backgroundColor: "#FFFFFF",
                borderRadius: "8px",
                padding: "16px",
                boxSizing: "border-box",
                boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.1)",
              }}
            >
              <form style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <input
                  type="text"
                  placeholder="Correo electrónico o número de teléfono"
                  aria-label="Correo electrónico o número de teléfono"
                  style={inputStyle}
                />
                <input
                  type="password"
                  placeholder="Contraseña"
                  aria-label="Contraseña"
                  style={inputStyle}
                />
                <button
                  type="button"
                  style={{
                    marginTop: "4px",
                    width: "100%",
                    height: "48px",
                    backgroundColor: "#1877F2",
                    color: "#FFFFFF",
                    fontSize: "20px",
                    fontWeight: 700,
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Iniciar sesión
                </button>
              </form>

              <div style={{ marginTop: "16px", textAlign: "center" }}>
                <a
                  href="#forgot-password"
                  style={{
                    fontSize: "14px",
                    fontWeight: 500,
                    color: "#1877F2",
                    textDecoration: "none",
                  }}
                >
                  ¿Has olvidado la contraseña?
                </a>
              </div>

              <div
                style={{
                  margin: "20px 0",
                  borderBottom: "1px solid #DADDE1",
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  paddingTop: "4px",
                  paddingBottom: "8px",
                }}
              >
                <button
                  type="button"
                  style={{
                    height: "48px",
                    padding: "0 16px",
                    backgroundColor: "#42B72A",
                    color: "#FFFFFF",
                    fontSize: "17px",
                    fontWeight: 700,
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Crear cuenta nueva
                </button>
              </div>
            </div>

            <p
              style={{
                marginTop: "28px",
                fontSize: "14px",
                color: "#1C1E21",
                textAlign: "center",
                padding: "0 8px",
              }}
            >
              <a
                href="#create-page"
                style={{
                  fontWeight: 700,
                  color: "#1C1E21",
                  textDecoration: "none",
                }}
              >
                Crea una página
              </a>{" "}
              para una celebridad, una marca o un negocio.
            </p>
          </div>
        </div>
      </main>

      <footer
        style={{
          width: "100%",
          backgroundColor: "#FFFFFF",
          padding: "20px 16px 24px",
          fontSize: "12px",
          color: "#737373",
          boxSizing: "border-box",
        }}
      >
        <div style={{ maxWidth: "980px", margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: "10px",
              rowGap: "4px",
            }}
          >
            {languages.map((lang) => (
              <a
                key={lang}
                href={`#lang-${lang}`}
                style={{
                  color: "#737373",
                  textDecoration: "none",
                  lineHeight: 1.4,
                }}
              >
                {lang}
              </a>
            ))}
            <button
              type="button"
              aria-label="Más idiomas"
              style={{
                width: "30px",
                height: "20px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#F5F6F7",
                border: "1px solid #CCD0D5",
                borderRadius: "2px",
                color: "#4B4F56",
                fontSize: "14px",
                fontWeight: 700,
                lineHeight: 1,
                cursor: "pointer",
              }}
            >
              +
            </button>
          </div>

          <div
            style={{
              margin: "10px 0",
              borderBottom: "1px solid #DDDFE2",
            }}
          />

          <nav
            aria-label="Enlaces del sitio"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: "20px",
              rowGap: "6px",
            }}
          >
            {footerLinks.map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(/\s+/g, "-")}`}
                style={{
                  color: "#737373",
                  textDecoration: "none",
                  lineHeight: 1.4,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>{item}</span>
                {item === "Opciones de anuncios" && (
                  <span
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      width: "11px",
                      height: "11px",
                      border: "1px solid #737373",
                      borderRadius: "2px",
                      fontSize: "8px",
                      lineHeight: "9px",
                      textAlign: "center",
                      fontWeight: 600,
                    }}
                  >
                    ▸
                  </span>
                )}
              </a>
            ))}
          </nav>

          <p style={{ marginTop: "20px", fontSize: "11px", color: "#737373" }}>
            Meta © 2026
          </p>
        </div>
      </footer>
    </div>
  );
}