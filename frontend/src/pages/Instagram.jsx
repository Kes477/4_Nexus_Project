import React from "react";

export default function Instagram() {
  const stories = [
    { name: "Tu historia", isOwn: true, bg: "#263238" },
    { name: "lil_japisla...", isOwn: false, bg: "#D7CCC8" },
    { name: "lofti232", isOwn: false, bg: "#90CAF9" },
    { name: "kenzoere", isOwn: false, bg: "#A1887F" },
  ];

  const footerLinks = [
    "Meta",
    "Información",
    "Blog",
    "Empleo",
    "Ayuda",
    "API",
    "Privacidad",
    "Condiciones",
    "Cuentas destacadas",
    "Ubicaciones",
    "Instagram Lite",
    "Subir contactos y no usuarios",
  ];

  const inputStyle = {
    width: "100%",
    height: "38px",
    padding: "0 10px",
    fontSize: "12px",
    color: "#262626",
    backgroundColor: "#FAFAFA",
    border: "1px solid #DBDBDB",
    borderRadius: "3px",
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
        backgroundColor: "#FAFAFA",
        fontFamily: "Helvetica, Arial, sans-serif",
        color: "#262626",
        boxSizing: "border-box",
      }}
    >
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "32px 16px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "820px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: "32px",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "380px",
              height: "580px",
              flexShrink: 0,
              userSelect: "none",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: "8px",
                width: "250px",
                height: "515px",
                backgroundColor: "#1C1C1E",
                borderRadius: "34px",
                padding: "10px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
                border: "1px solid #3A3A3C",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  backgroundColor: "#FFFFFF",
                  borderRadius: "25px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    padding: "10px 16px 6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "10px",
                    fontWeight: 600,
                    color: "#262626",
                  }}
                >
                  <span>8:04</span>
                  <span
                    style={{
                      width: "12px",
                      height: "12px",
                      borderRadius: "9999px",
                      border: "1px solid #8E8E8E",
                      display: "inline-block",
                    }}
                  />
                </div>

                <div style={{ padding: "0 12px 8px" }}>
                  <div
                    style={{
                      width: "100%",
                      height: "26px",
                      backgroundColor: "#EFEFEF",
                      borderRadius: "8px",
                      padding: "0 10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "11px",
                      color: "#8E8E8E",
                      boxSizing: "border-box",
                    }}
                  >
                    <span>🔍</span>
                    <span>Buscar</span>
                  </div>
                </div>

                <div style={{ padding: "0 12px 8px" }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 12px",
                      border: "1px solid #DBDBDB",
                      borderRadius: "4px",
                      fontSize: "10px",
                      fontWeight: 600,
                    }}
                  >
                    Viajes
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr",
                    gap: "2px",
                    flex: 1,
                    backgroundColor: "#EFEFEF",
                  }}
                >
                  <div
                    style={{
                      background: "linear-gradient(to top right, #3B82F6, #60A5FA, #93C5FD)",
                      position: "relative",
                      display: "flex",
                      alignItems: "flex-end",
                      padding: "8px",
                    }}
                  >
                    <div
                      style={{
                        width: "40px",
                        height: "64px",
                        borderTopLeftRadius: "9999px",
                        borderTopRightRadius: "9999px",
                        background: "linear-gradient(to top, #F59E0B, #EC4899, #8B5CF6)",
                        margin: "0 auto",
                        opacity: 0.85,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      background: "linear-gradient(to bottom right, #FDE68A, #D97706)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        width: "64px",
                        height: "48px",
                        backgroundColor: "rgba(120, 53, 15, 0.3)",
                        borderRadius: "4px",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      background: "linear-gradient(to top right, #D6D3D1, #78716C)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        width: "56px",
                        height: "64px",
                        border: "4px solid rgba(87, 83, 78, 0.5)",
                        borderTopLeftRadius: "8px",
                        borderTopRightRadius: "8px",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      background: "linear-gradient(to right, #FEE2E2, #FDBA74)",
                    }}
                  />
                </div>

                <div
                  style={{
                    height: "34px",
                    backgroundColor: "#FFFFFF",
                    borderTop: "1px solid #DBDBDB",
                    padding: "0 20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "12px",
                    color: "#262626",
                  }}
                >
                  <span>⌂</span>
                  <span>○</span>
                  <span>◁</span>
                </div>
              </div>
            </div>

            <div
              style={{
                position: "absolute",
                right: 0,
                bottom: "8px",
                width: "262px",
                height: "535px",
                backgroundColor: "#111111",
                borderRadius: "38px",
                padding: "11px",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
                border: "1px solid #2C2C2E",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  width: "105px",
                  height: "18px",
                  backgroundColor: "#111111",
                  borderBottomLeftRadius: "12px",
                  borderBottomRightRadius: "12px",
                  margin: "0 auto",
                  position: "relative",
                  zIndex: 2,
                }}
              />

              <div
                style={{
                  width: "100%",
                  height: "calc(100% - 18px)",
                  marginTop: "-18px",
                  backgroundColor: "#FFFFFF",
                  borderRadius: "28px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    padding: "6px 16px 6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "10px",
                    fontWeight: 600,
                    color: "#111111",
                  }}
                >
                  <span>9:41</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ fontSize: "8px" }}>•••</span>
                    <span
                      style={{
                        width: "14px",
                        height: "8px",
                        backgroundColor: "#111111",
                        borderRadius: "2px",
                        display: "inline-block",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: "6px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #EFEFEF",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Grand Hotel', 'Billabong', cursive",
                      fontSize: "21px",
                      fontWeight: 400,
                      letterSpacing: "-0.02em",
                      color: "#262626",
                      lineHeight: 1,
                    }}
                  >
                    Instagram
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#262626" }}>
                    <span
                      style={{
                        width: "16px",
                        height: "16px",
                        border: "1px solid #262626",
                        borderRadius: "4px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "11px",
                        lineHeight: 1,
                      }}
                    >
                      +
                    </span>
                    <span style={{ fontSize: "14px", lineHeight: 1 }}>♡</span>
                    <span style={{ fontSize: "13px", lineHeight: 1 }}>✉</span>
                  </div>
                </div>

                <div
                  style={{
                    padding: "8px 10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    borderBottom: "1px solid #EFEFEF",
                    overflow: "hidden",
                  }}
                >
                  {stories.map((story) => (
                    <div
                      key={story.name}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        flexShrink: 0,
                        width: "48px",
                      }}
                    >
                      <div
                        style={{
                          position: "relative",
                          width: "42px",
                          height: "42px",
                          borderRadius: "9999px",
                          padding: "2px",
                          boxSizing: "border-box",
                          border: story.isOwn ? "1px solid #DBDBDB" : "none",
                          background: story.isOwn
                            ? "transparent"
                            : "linear-gradient(to top right, #FCAF45, #E1306C, #833AB4)",
                        }}
                      >
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            borderRadius: "9999px",
                            border: "2px solid #FFFFFF",
                            backgroundColor: story.bg,
                            boxSizing: "border-box",
                          }}
                        />
                        {story.isOwn && (
                          <span
                            style={{
                              position: "absolute",
                              bottom: "-2px",
                              right: "-2px",
                              width: "14px",
                              height: "14px",
                              borderRadius: "9999px",
                              backgroundColor: "#0095F6",
                              color: "#FFFFFF",
                              fontSize: "10px",
                              fontWeight: 700,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              border: "1px solid #FFFFFF",
                            }}
                          >
                            +
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          marginTop: "4px",
                          fontSize: "9px",
                          color: "#262626",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          width: "100%",
                          textAlign: "center",
                        }}
                      >
                        {story.name}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    padding: "6px 10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div
                      style={{
                        width: "20px",
                        height: "20px",
                        borderRadius: "9999px",
                        background: "linear-gradient(to top right, #FCAF45, #E1306C)",
                        padding: "1.5px",
                        boxSizing: "border-box",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: "9999px",
                          backgroundColor: "#374151",
                        }}
                      />
                    </div>
                    <span style={{ fontSize: "10px", fontWeight: 600, color: "#262626" }}>
                      eloears
                    </span>
                  </div>
                  <span style={{ fontSize: "11px", color: "#262626", fontWeight: 700 }}>
                    •••
                  </span>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "215px",
                    background: "linear-gradient(to bottom, #38BDF8, #7DD3FC, #D6B89C)",
                    position: "relative",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: "125px",
                      height: "145px",
                      backgroundColor: "#E7E5E4",
                      borderTopLeftRadius: "45px",
                      borderTopRightRadius: "45px",
                      position: "relative",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      paddingTop: "12px",
                    }}
                  >
                    <div
                      style={{
                        width: "74px",
                        height: "64px",
                        borderRadius: "9999px",
                        backgroundColor: "#8D5524",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <div
                        style={{
                          width: "46px",
                          height: "48px",
                          borderRadius: "9999px",
                          backgroundColor: "#D99B78",
                        }}
                      />
                    </div>
                  </div>
                  <div
                    style={{
                      width: "72px",
                      height: "88px",
                      backgroundColor: "#F8FAFC",
                      borderTopLeftRadius: "28px",
                      borderTopRightRadius: "28px",
                      marginLeft: "-24px",
                      borderTop: "8px solid #1E293B",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        width: "12px",
                        height: "12px",
                        backgroundColor: "#1E293B",
                        borderRadius: "9999px",
                        position: "absolute",
                        top: "4px",
                        left: "8px",
                      }}
                    />
                    <div
                      style={{
                        width: "12px",
                        height: "12px",
                        backgroundColor: "#1E293B",
                        borderRadius: "9999px",
                        position: "absolute",
                        top: "4px",
                        right: "8px",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: "8px 10px 4px",
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        color: "#262626",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span>♡</span>
                        <span>💬</span>
                        <span>➤</span>
                      </div>
                      <span>🔖</span>
                    </div>
                    <p style={{ margin: "4px 0 0", fontSize: "9px", color: "#262626" }}>
                      Le gusta a <span style={{ fontWeight: 600 }}>kenzoere</span> y a{" "}
                      <span style={{ fontWeight: 600 }}>otras personas</span>
                    </p>
                    <p
                      style={{
                        margin: "2px 0 0",
                        fontSize: "9px",
                        color: "#262626",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>photosbyean</span> Buenos momentos. Gran vibra.
                    </p>
                  </div>

                  <div
                    style={{
                      paddingTop: "6px",
                      paddingBottom: "4px",
                      borderTop: "1px solid #EFEFEF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingLeft: "8px",
                      paddingRight: "8px",
                      fontSize: "12px",
                      color: "#262626",
                    }}
                  >
                    <span>⌂</span>
                    <span>🔍</span>
                    <span>▶</span>
                    <span>🛍</span>
                    <span
                      style={{
                        width: "16px",
                        height: "16px",
                        borderRadius: "9999px",
                        backgroundColor: "#D1D5DB",
                        display: "inline-block",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              width: "100%",
              maxWidth: "350px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #DBDBDB",
                padding: "36px 40px 24px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                boxSizing: "border-box",
              }}
            >
              <h1
                style={{
                  fontFamily: "'Grand Hotel', 'Billabong', cursive",
                  fontSize: "46px",
                  fontWeight: 400,
                  color: "#262626",
                  letterSpacing: "-0.02em",
                  lineHeight: 1,
                  margin: "0 0 32px 0",
                  userSelect: "none",
                }}
              >
                Instagram
              </h1>

              <form style={{ width: "100%", display: "flex", flexDirection: "column", gap: "6px" }}>
                <input
                  type="text"
                  placeholder="Teléfono, usuario o correo electrónico"
                  aria-label="Teléfono, usuario o correo electrónico"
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
                    marginTop: "8px",
                    width: "100%",
                    height: "32px",
                    backgroundColor: "rgba(0, 149, 246, 0.5)",
                    color: "#FFFFFF",
                    fontSize: "14px",
                    fontWeight: 600,
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                  }}
                >
                  Entrar
                </button>
              </form>

              <div
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  margin: "16px 0",
                }}
              >
                <div style={{ flex: 1, height: "1px", backgroundColor: "#DBDBDB" }} />
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#8E8E8E",
                    textTransform: "uppercase",
                  }}
                >
                  O
                </span>
                <div style={{ flex: 1, height: "1px", backgroundColor: "#DBDBDB" }} />
              </div>

              <button
                type="button"
                style={{
                  marginTop: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#385185",
                  backgroundColor: "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    width: "16px",
                    height: "16px",
                    backgroundColor: "#385185",
                    color: "#FFFFFF",
                    borderRadius: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  f
                </span>
                <span>Iniciar sesión con Facebook</span>
              </button>

              <a
                href="#forgot-password"
                style={{
                  marginTop: "16px",
                  fontSize: "12px",
                  color: "#00376B",
                  textDecoration: "none",
                }}
              >
                ¿Has olvidado la contraseña?
              </a>
            </div>

            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #DBDBDB",
                padding: "20px 16px",
                textAlign: "center",
                boxSizing: "border-box",
              }}
            >
              <p style={{ margin: 0, fontSize: "14px", color: "#262626" }}>
                ¿No tienes una cuenta?{" "}
                <a
                  href="#register"
                  style={{
                    fontWeight: 600,
                    color: "#0095F6",
                    textDecoration: "none",
                  }}
                >
                  Regístrate
                </a>
              </p>
            </div>

            <div
              style={{
                paddingTop: "8px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <p style={{ margin: "0 0 16px 0", fontSize: "14px", color: "#262626" }}>
                Descarga la aplicación.
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <a
                  href="#app-store"
                  style={{
                    height: "40px",
                    padding: "0 12px",
                    backgroundColor: "#000000",
                    color: "#FFFFFF",
                    borderRadius: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    border: "1px solid rgba(166, 166, 166, 0.4)",
                    textDecoration: "none",
                    boxSizing: "border-box",
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    style={{ width: "20px", height: "20px", flexShrink: 0 }}
                    aria-hidden="true"
                  >
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.86-1.02 2.97 1.07.08 2.17-.54 2.84-1.35z" />
                  </svg>
                  <div style={{ display: "flex", flexDirection: "column", textAlign: "left", lineHeight: 1.15 }}>
                    <span style={{ fontSize: "9px" }}>Consíguelo en el</span>
                    <span style={{ fontSize: "13px", fontWeight: 600 }}>App Store</span>
                  </div>
                </a>

                <a
                  href="#google-play"
                  style={{
                    height: "40px",
                    padding: "0 12px",
                    backgroundColor: "#000000",
                    color: "#FFFFFF",
                    borderRadius: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    border: "1px solid rgba(166, 166, 166, 0.4)",
                    textDecoration: "none",
                    boxSizing: "border-box",
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    style={{ width: "20px", height: "20px", flexShrink: 0 }}
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M3.6 2.4c-.3.3-.5.8-.5 1.4v16.4c0 .6.2 1.1.5 1.4l.1.1 9.2-9.2v-.2L3.7 2.3l-.1.1z"
                    />
                    <path
                      fill="#34A853"
                      d="M16 15.5l-3.1-3.1v-.2L16 9.1l.1.1 3.6 2.1c1 .6 1 1.5 0 2.1l-3.6 2.1-.1 0z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M16.1 15.4L12.9 12.2 3.6 21.5c.3.4.9.4 1.6 0l10.9-6.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M16.1 9L5.2 2.9c-.7-.4-1.3-.4-1.6 0l9.3 9.3L16.1 9z"
                    />
                  </svg>
                  <div style={{ display: "flex", flexDirection: "column", textAlign: "left", lineHeight: 1.15 }}>
                    <span style={{ fontSize: "8px", textTransform: "uppercase" }}>Disponible en</span>
                    <span style={{ fontSize: "13px", fontWeight: 600 }}>Google Play</span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer
        style={{
          width: "100%",
          padding: "16px 16px 40px",
          fontSize: "12px",
          color: "#8E8E8E",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            maxWidth: "980px",
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <nav
            aria-label="Enlaces de Instagram"
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              columnGap: "16px",
              rowGap: "6px",
            }}
          >
            {footerLinks.map((link) => (
              <a
                key={link}
                href={`#${link.toLowerCase().replace(/\s+/g, "-")}`}
                style={{
                  color: "#8E8E8E",
                  textDecoration: "none",
                }}
              >
                {link}
              </a>
            ))}
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <span>Español ⌄</span>
            <span>© 2026 Instagram from Meta</span>
          </div>
        </div>
      </footer>
    </div>
  );
}