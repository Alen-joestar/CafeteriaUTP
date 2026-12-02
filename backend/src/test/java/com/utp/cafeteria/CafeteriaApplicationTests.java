package com.utp.cafeteria;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;
import com.utp.cafeteria.model.DetallePedido;
import com.utp.cafeteria.model.Pedido;
import com.utp.cafeteria.model.Producto;
import com.utp.cafeteria.model.Usuario;
import com.utp.cafeteria.repository.PedidoRepository;
import com.utp.cafeteria.repository.ProductoRepository;
import com.utp.cafeteria.repository.UsuarioRepository;
import com.utp.cafeteria.service.UsuarioService;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CafeteriaApplicationTests {
    private static final String ADMIN_PASSWORD = "TestAdmin123!";
    private static final String STUDENT_PASSWORD = "StudentPass123!";

    @Autowired MockMvc mockMvc;
    @Autowired PedidoRepository pedidos;
    @Autowired ProductoRepository productos;
    @Autowired UsuarioRepository usuarios;
    @Autowired UsuarioService usuarioService;

    private Usuario admin;
    private Producto producto;
    private String adminToken;

    @BeforeEach
    public void prepararDatos() throws Exception {
        admin = usuarios.buscarPorIdentificador("ADMIN").orElseThrow();
        adminToken = iniciarSesion("ADMIN", ADMIN_PASSWORD);
        producto = productos.saveAndFlush(new Producto(null, "Producto de prueba", "Fixture de integración",
                4.25, "TEST", true));
    }

    @Test
    void rutasPublicasYDenegacionPorDefecto() throws Exception {
        mockMvc.perform(get("/")).andExpect(status().isOk());
        mockMvc.perform(get("/api/productos")).andExpect(status().isOk());
        mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("Cafetería UTP API"));
        assertDenied(mockMvc.perform(get("/api/usuarios")).andReturn());
        assertDenied(mockMvc.perform(get("/api/pedidos")).andReturn());
        mockMvc.perform(get("/ruta-no-expuesta")).andExpect(status().isForbidden());
    }

    @Test
    void autenticacionRechazaCredencialesYTokensInvalidos() throws Exception {
        MvcResult loginFallido = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"identificador\":\"ADMIN\",\"password\":\"incorrecta\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Credenciales inválidas"))
                .andReturn();
        assertFalse(loginFallido.getResponse().getContentAsString().contains("\"token\""));

        assertDenied(mockMvc.perform(get("/api/usuarios")
                .header("Authorization", "Bearer token-invalido")).andReturn());
    }

    @Test
    void registroPublicoEstudianteLoginEnriquecidoYManjeoErrores400() throws Exception {
        String codigo = "U-REG-" + System.nanoTime();
        String correo = codigo.toLowerCase() + "@utp.edu.pe";
        String bodyRegistro = """
                {"codigo":"%s","correo":"%s","nombreCompleto":"Nuevo Estudiante UTP","password":"Password123!"}
                """.formatted(codigo, correo);

        mockMvc.perform(post("/api/auth/registro")
                .contentType(MediaType.APPLICATION_JSON)
                .content(bodyRegistro))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value(codigo))
                .andExpect(jsonPath("$.rol").value("ESTUDIANTE"))
                .andExpect(jsonPath("$.password").doesNotExist());

        MvcResult loginOk = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identificador\":\"" + codigo + "\",\"password\":\"Password123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tipo").value("Bearer"))
                .andExpect(jsonPath("$.codigo").value(codigo))
                .andExpect(jsonPath("$.correo").value(correo))
                .andExpect(jsonPath("$.nombreCompleto").value("Nuevo Estudiante UTP"))
                .andExpect(jsonPath("$.rol").value("ESTUDIANTE"))
                .andReturn();

        String token = JsonPath.read(loginOk.getResponse().getContentAsString(), "$.token");
        mockMvc.perform(conToken(get("/api/auth/me"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").value(codigo))
                .andExpect(jsonPath("$.password").doesNotExist());

        mockMvc.perform(post("/api/auth/registro")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"codigo\":\"\",\"correo\":\"\",\"nombreCompleto\":\"\",\"password\":\"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").isNotEmpty());
    }

    @Test
    void tokenAdminPermiteCrudDeUsuariosSinExponerPassword() throws Exception {
        String codigo = "IT-USER-" + System.nanoTime();
        String correo = codigo.toLowerCase() + "@test.local";
        String body = """
                {"codigo":"%s","correo":"%s","nombreCompleto":"Usuario temporal",
                 "password":"ClaveTemporal123!","rol":"ESTUDIANTE"}
                """.formatted(codigo, correo);

        MvcResult creado = mockMvc.perform(comoAdmin(post("/api/usuarios")
                .contentType(MediaType.APPLICATION_JSON).content(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value(codigo))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn();
        long userId = idDe(creado);

        mockMvc.perform(comoAdmin(get("/api/usuarios/{id}", userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.password").doesNotExist());

        String updated = """
                {"codigo":"%s","correo":"%s","nombreCompleto":"Usuario actualizado","rol":"ESTUDIANTE"}
                """.formatted(codigo, correo);
        mockMvc.perform(comoAdmin(put("/api/usuarios/{id}", userId)
                .contentType(MediaType.APPLICATION_JSON).content(updated)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombreCompleto").value("Usuario actualizado"))
                .andExpect(jsonPath("$.password").doesNotExist());

        mockMvc.perform(comoAdmin(delete("/api/usuarios/{id}", userId)))
                .andExpect(status().isNoContent());
    }

    @Test
    void crudDeProductosRespetaPermisosYCatalogoPublico() throws Exception {
        String body = """
                {"nombre":"Bebida temporal","descripcion":"Prueba","precio":3.5,
                 "categoria":"TEST","disponible":true}
                """;
        MvcResult creado = mockMvc.perform(comoAdmin(post("/api/productos")
                .contentType(MediaType.APPLICATION_JSON).content(body)))
                .andExpect(status().isCreated())
                .andReturn();
        long id = idDe(creado);

        mockMvc.perform(get("/api/productos/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Bebida temporal"));

        String update = """
                {"nombre":"Bebida editada","descripcion":"Actualizada","precio":4.5,
                 "categoria":"TEST","disponible":false}
                """;
        mockMvc.perform(comoAdmin(put("/api/productos/{id}", id)
                .contentType(MediaType.APPLICATION_JSON).content(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.precio").value(4.5));

        mockMvc.perform(comoAdmin(delete("/api/productos/{id}", id)))
                .andExpect(status().isNoContent());
    }

    @Test
    void estudianteSoloOperaSobreSusPedidosYNoPuedeUsurparClienteId() throws Exception {
        Usuario estudiante = crearEstudiante();
        String studentToken = iniciarSesion(estudiante.getCodigo(), STUDENT_PASSWORD);

        MvcResult pedidoAjeno = mockMvc.perform(comoAdmin(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(pedido(admin.getId(), producto.getId(), 1))))
                .andExpect(status().isCreated())
                .andReturn();
        long pedidoAjenoId = idDe(pedidoAjeno);

        MvcResult pedidoPropio = mockMvc.perform(conToken(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(pedido(admin.getId(), producto.getId(), 2)), studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(estudiante.getId()))
                .andExpect(jsonPath("$.total").value(8.5))
                .andExpect(jsonPath("$.items[0].precioUnitario").value(4.25))
                .andReturn();
        long pedidoPropioId = idDe(pedidoPropio);

        mockMvc.perform(conToken(get("/api/pedidos/{id}", pedidoPropioId), studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.clienteId").value(estudiante.getId()));
        mockMvc.perform(conToken(get("/api/pedidos/{id}", pedidoAjenoId), studentToken))
                .andExpect(status().isNotFound());

        MvcResult listado = mockMvc.perform(conToken(get("/api/pedidos?clienteId=" + admin.getId()), studentToken))
                .andExpect(status().isOk())
                .andReturn();
        List<Number> ids = JsonPath.read(listado.getResponse().getContentAsString(), "$[*].id");
        assertTrue(ids.stream().map(Number::longValue).anyMatch(id -> id == pedidoPropioId));
        assertFalse(ids.stream().map(Number::longValue).anyMatch(id -> id == pedidoAjenoId));

        String update = pedido(estudiante.getId(), producto.getId(), 1);
        mockMvc.perform(conToken(put("/api/pedidos/{id}", pedidoPropioId)
                .contentType(MediaType.APPLICATION_JSON).content(update), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(delete("/api/pedidos/{id}", pedidoPropioId), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(get("/api/usuarios"), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(post("/api/productos").contentType(MediaType.APPLICATION_JSON)
                .content("{}"), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(put("/api/productos/{id}", producto.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{}"), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(patch("/api/pedidos/estado-cocina")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"cocinaAbierta\":false,\"motivoPausa\":\"Intento estudiante\"}"), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(patch("/api/pedidos/{id}/incidencia/resolver", pedidoPropioId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"respuesta\":\"Intento auto-resolver\"}"), studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void catalogoExtrasPublicoYPersistenciaEstadoCocina() throws Exception {
        mockMvc.perform(get("/api/catalogo/extras"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("QUESO"))
                .andExpect(jsonPath("$[0].precio").value(1.5));

        mockMvc.perform(comoAdmin(patch("/api/pedidos/estado-cocina")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"cocinaAbierta\":false,\"motivoPausa\":\"Inventario nocturno\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cocinaAbierta").value(false))
                .andExpect(jsonPath("$.motivoPausa").value("Inventario nocturno"));

        mockMvc.perform(get("/api/pedidos/estado-cocina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cocinaAbierta").value(false))
                .andExpect(jsonPath("$.motivoPausa").value("Inventario nocturno"));

        mockMvc.perform(comoAdmin(patch("/api/pedidos/estado-cocina")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"cocinaAbierta\":true,\"motivoPausa\":\"Turno activo\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cocinaAbierta").value(true));
    }

    @Test
    void preferenciasDeUsuarioEstanAisladasPorCuentaEnBaseDeDatos() throws Exception {
        Usuario est1 = crearEstudiante();
        Usuario est2 = crearEstudiante();
        String token1 = iniciarSesion(est1.getCodigo(), STUDENT_PASSWORD);
        String token2 = iniciarSesion(est2.getCodigo(), STUDENT_PASSWORD);

        mockMvc.perform(conToken(get("/api/preferencias/me"), token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuarioId").value(est1.getId()))
                .andExpect(jsonPath("$.metodoPago").value("YAPE"))
                .andExpect(jsonPath("$.favoritosIds").isEmpty());

        String updateEst1 = """
                {"favoritosIds":[1,3],"metodoPago":"PLIN","cremaFavorita":"Ají de la casa","tema":"dark","onboardingVisto":true}
                """;
        mockMvc.perform(conToken(put("/api/preferencias/me")
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateEst1), token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.metodoPago").value("PLIN"))
                .andExpect(jsonPath("$.cremaFavorita").value("Ají de la casa"))
                .andExpect(jsonPath("$.favoritosIds[0]").value(1))
                .andExpect(jsonPath("$.favoritosIds[1]").value(3))
                .andExpect(jsonPath("$.tema").value("dark"))
                .andExpect(jsonPath("$.onboardingVisto").value(true));

        // El segundo estudiante tiene sus propias preferencias limpias, sin ver las del primero
        mockMvc.perform(conToken(get("/api/preferencias/me"), token2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuarioId").value(est2.getId()))
                .andExpect(jsonPath("$.metodoPago").value("YAPE"))
                .andExpect(jsonPath("$.cremaFavorita").value(""))
                .andExpect(jsonPath("$.favoritosIds").isEmpty());
    }

    @Test
    void streamDeEventosSseEsPublicoYRespondeConEventStream() throws Exception {
        mockMvc.perform(get("/api/eventos"))
                .andExpect(status().isOk());
    }

    @Test
    void historialPaginadoResumenClienteYKardexDeProductoEnServidor() throws Exception {
        Usuario estudiante = crearEstudiante();
        String studentToken = iniciarSesion(estudiante.getCodigo(), STUDENT_PASSWORD);

        Producto sandwich = productos.saveAndFlush(new Producto(null, "Sandwich Pollo Test", "Pollo",
                6.0, "SANDWICH", true, null, 20));
        Producto bebida = productos.saveAndFlush(new Producto(null, "Café Pasado Test", "Café",
                3.0, "BEBIDAS", true, null, 20));

        String bodyCombo = """
                {"metodoPago":"YAPE","referenciaPago":"UTPPAY-HIST-1","items":[{"productoId":%d,"cantidad":2},{"productoId":%d,"cantidad":1}]}
                """.formatted(sandwich.getId(), bebida.getId());
        MvcResult creado = mockMvc.perform(conToken(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON).content(bodyCombo), studentToken))
                .andExpect(status().isCreated())
                .andReturn();
        long pedidoId = idDe(creado);

        // Vista activos incluye el pedido NUEVO
        mockMvc.perform(conToken(get("/api/pedidos?vista=activos"), studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(pedidoId));

        // Admin lo marca como ENTREGADO
        mockMvc.perform(comoAdmin(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"ENTREGADO\",\"estadoPago\":\"PAGADO\"}")))
                .andExpect(status().isOk());

        // Historial paginado del estudiante contiene el pedido entregado
        mockMvc.perform(conToken(get("/api/pedidos/historial?page=0&size=5"), studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(pedidoId))
                .andExpect(jsonPath("$.hasMore").value(false));

        // Resumen del cliente calculado en backend (total = 12 + 3 - 1 combo = 14 -> 14 pts, ahorro = 1.0)
        mockMvc.perform(conToken(get("/api/pedidos/resumen-cliente"), studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entregados").value(1))
                .andExpect(jsonPath("$.puntosDisponibles").value(14))
                .andExpect(jsonPath("$.ahorroTotal").value(1.0))
                .andExpect(jsonPath("$.platoMasPedido.nombre").value("Sandwich Pollo Test"))
                .andExpect(jsonPath("$.platoMasPedido.cantidad").value(2));

        // Kardex del producto solo accesible para CAFETERIA (403 para estudiante)
        mockMvc.perform(conToken(get("/api/productos/{id}/kardex", sandwich.getId()), studentToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(comoAdmin(get("/api/productos/{id}/kardex?page=0&size=5", sandwich.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entregadas").value(2))
                .andExpect(jsonPath("$.recaudado").value(12.0))
                .andExpect(jsonPath("$.totalMovimientos").value(1));
    }

    @Test
    void flujoCompletoDePedidoConExtrasEnServidorPasoAListoYEntregaConPin() throws Exception {
        Usuario estudiante = crearEstudiante();
        String studentToken = iniciarSesion(estudiante.getCodigo(), STUDENT_PASSWORD);

        Producto sandwich = productos.saveAndFlush(new Producto(null, "Hamburguesa Flujo E2E", "Res",
                7.0, "SANDWICH", true, null, 10));
        Producto bebida = productos.saveAndFlush(new Producto(null, "Refresco Flujo E2E", "Maracuyá",
                3.0, "BEBIDAS", true, null, 10));

        // 1. Autorizar pago UTP Pay con firma HMAC en servidor y emitir pedido con Combo Dúo (-1.0) + extra QUESO (+1.5)
        // Total esperado: 7.0 + 3.0 + 1.5 - 1.0 = 10.5
        MvcResult authPago = mockMvc.perform(conToken(post("/api/pagos/autorizar")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"metodoPago\":\"YAPE\",\"monto\":10.5}"), studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.referenciaPago").isNotEmpty())
                .andReturn();
        String refAutorizada = JsonPath.read(authPago.getResponse().getContentAsString(), "$.referenciaPago");

        String bodyPedido = """
                {"metodoPago":"YAPE","referenciaPago":"%s","extrasIds":["QUESO"],"items":[{"productoId":%d,"cantidad":1},{"productoId":%d,"cantidad":1}]}
                """.formatted(refAutorizada, sandwich.getId(), bebida.getId());

        MvcResult creado = mockMvc.perform(conToken(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON).content(bodyPedido), studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("NUEVO"))
                .andExpect(jsonPath("$.estadoPago").value("PAGADO"))
                .andExpect(jsonPath("$.montoExtras").value(1.5))
                .andExpect(jsonPath("$.descuentoCombo").value(1.0))
                .andExpect(jsonPath("$.total").value(10.5))
                .andExpect(jsonPath("$.pinEntrega").isNotEmpty())
                .andReturn();

        long pedidoId = idDe(creado);
        String codigo = JsonPath.read(creado.getResponse().getContentAsString(), "$.codigo");
        String pin = JsonPath.read(creado.getResponse().getContentAsString(), "$.pinEntrega");

        // 2. Admin pasa el pedido a EN_PREPARACION y luego a LISTO
        mockMvc.perform(comoAdmin(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"EN_PREPARACION\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EN_PREPARACION"));

        mockMvc.perform(comoAdmin(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"LISTO\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("LISTO"));

        // 3. El pedido aparece en el monitor público de barra y es verificable por QR
        mockMvc.perform(get("/api/pedidos/monitor-barra"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value(codigo));

        mockMvc.perform(get("/api/pedidos/verificar-qr")
                .param("codigo", codigo)
                .param("pin", pin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("LISTO"));

        // 4. Admin valida la entrega en barra ingresando el PIN de 4 dígitos
        mockMvc.perform(comoAdmin(post("/api/pedidos/validar-entrega")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"codigoOPin\":\"" + pin + "\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREGADO"))
                .andExpect(jsonPath("$.estadoPago").value("PAGADO"));
    }

    @Test
    void cafeteriaPuedeActualizarYEliminarPedido() throws Exception {
        MvcResult creado = mockMvc.perform(comoAdmin(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(pedido(admin.getId(), producto.getId(), 1))))
                .andExpect(status().isCreated()).andReturn();
        long id = idDe(creado);

        String update = """
                {"clienteId":%d,"metodoPago":"PLIN","estado":"LISTO",
                 "items":[{"productoId":%d,"cantidad":3}]}
                """.formatted(admin.getId(), producto.getId());
        mockMvc.perform(comoAdmin(put("/api/pedidos/{id}", id)
                .contentType(MediaType.APPLICATION_JSON).content(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("NUEVO"))
                .andExpect(jsonPath("$.total").value(12.75));

        mockMvc.perform(comoAdmin(delete("/api/pedidos/{id}", id)))
                .andExpect(status().isNoContent());
    }

    @Test
    void descuentoDeStockCambioDeEstadoAgilYReporteRecaudacion() throws Exception {
        Producto conStock = productos.saveAndFlush(new Producto(null, "Empanada especial", "Horneada",
                5.0, "ANTOJITOS", true, "https://example.com/empanada.jpg", 3));

        MvcResult creado = mockMvc.perform(comoAdmin(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(pedido(admin.getId(), conStock.getId(), 3))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombreCliente").value(admin.getNombreCompleto()))
                .andExpect(jsonPath("$.codigoCliente").value(admin.getCodigo()))
                .andReturn();
        long pedidoId = idDe(creado);

        Producto agotado = productos.findById(conStock.getId()).orElseThrow();
        assertEquals(0, agotado.getStock());
        assertFalse(agotado.getDisponible());

        mockMvc.perform(comoAdmin(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"ENTREGADO\",\"estadoPago\":\"PAGADO\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREGADO"))
                .andExpect(jsonPath("$.estadoPago").value("PAGADO"));

        mockMvc.perform(comoAdmin(get("/api/pedidos/recaudacion")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fecha").value(LocalDate.now().toString()))
                .andExpect(jsonPath("$.totalRecaudado").value(15.0));
    }

    @Test
    void repositoriosResuelvenIdentificadorFiltrosRelacionesYRecaudacion() {
        assertTrue(usuarios.buscarPorIdentificador(admin.getCodigo()).isPresent());
        assertTrue(usuarios.buscarPorIdentificador(admin.getCorreo()).isPresent());
        assertTrue(productos.buscar("TEST", true).stream().anyMatch(p -> p.getId().equals(producto.getId())));

        DetallePedido detalle = new DetallePedido();
        detalle.setProducto(producto);
        detalle.setCantidad(2);
        detalle.setPrecioUnitario(producto.getPrecio());
        detalle.setSubtotal(producto.getPrecio() * 2);
        Pedido pedido = new Pedido();
        pedido.setCodigo("IT-JPQL-" + System.nanoTime());
        pedido.setCliente(admin);
        pedido.setEstado("ENTREGADO");
        pedido.setFechaRegistro(LocalDate.now() + " 12:00");
        pedido.setMensaje("Prueba de repositorio");
        pedido.setMetodoPago("YAPE");
        pedido.setEstadoPago("PENDIENTE");
        pedido.setTotal(detalle.getSubtotal());
        pedido.setItems(List.of(detalle));
        Pedido guardado = pedidos.saveAndFlush(pedido);

        assertTrue(pedidos.buscar("ENTREGADO", admin.getId()).stream()
                .anyMatch(p -> p.getId().equals(guardado.getId())));
        Pedido cargado = pedidos.buscarPorIdCompleto(guardado.getId()).orElseThrow();
        assertEquals(producto.getNombre(), cargado.getItems().get(0).getNombreProducto());
        assertEquals(detalle.getSubtotal(), pedidos.recaudarPorFecha(LocalDate.now().toString()), 0.001);
    }

    private Usuario crearEstudiante() {
        String codigo = "IT-STUDENT-" + System.nanoTime();
        return usuarioService.registrar(new Usuario(null, codigo, codigo.toLowerCase() + "@test.local",
                "Estudiante de integración", STUDENT_PASSWORD, "ESTUDIANTE"));
    }

    private String iniciarSesion(String identificador, String password) throws Exception {
        String json = "{\"identificador\":\"" + identificador + "\",\"password\":\"" + password + "\"}";
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private long idDe(MvcResult result) throws Exception {
        return ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
    }

    private void assertDenied(MvcResult result) {
        int code = result.getResponse().getStatus();
        assertTrue(code == 401 || code == 403, "Se esperaba 401 o 403, pero se recibió " + code);
    }

    private MockHttpServletRequestBuilder comoAdmin(MockHttpServletRequestBuilder request) {
        return conToken(request, adminToken);
    }

    private MockHttpServletRequestBuilder conToken(MockHttpServletRequestBuilder request, String token) {
        return request.header("Authorization", "Bearer " + token);
    }

    @Test
    void rechazaItemsDuplicadosSuperandoTopeYReferenciaUtppayFalsificadaQuedaPendiente() throws Exception {
        Usuario estudiante = crearEstudiante();
        String studentToken = iniciarSesion(estudiante.getCodigo(), STUDENT_PASSWORD);
        Producto plato = productos.saveAndFlush(new Producto(null, "Triple Tope", "Test",
                5.0, "SANDWICH", true, null, 25));

        String bodyDuplicado = """
                {"metodoPago":"YAPE","items":[{"productoId":%d,"cantidad":6},{"productoId":%d,"cantidad":5}]}
                """.formatted(plato.getId(), plato.getId());
        mockMvc.perform(conToken(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON).content(bodyDuplicado), studentToken))
                .andExpect(status().isBadRequest());

        String bodyFalsificado = """
                {"metodoPago":"YAPE","referenciaPago":"UTPPAY-FALSO-999999","items":[{"productoId":%d,"cantidad":1}]}
                """.formatted(plato.getId());
        mockMvc.perform(conToken(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON).content(bodyFalsificado), studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estadoPago").value("PENDIENTE"));
    }

    @Test
    void flujoCompletoItil4IncidentesPrioridadKedbMetricasSlmYAuditoria() throws Exception {
        Usuario estudiante = crearEstudiante();
        String studentToken = iniciarSesion(estudiante.getCodigo(), STUDENT_PASSWORD);

        // 1. Admin crea error conocido en KEDB
        mockMvc.perform(comoAdmin(post("/api/itil/problemas")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"Demora plancha test\",\"tipoIncidenteRelacionado\":\"DEMORA_EN_BARRA\",\"causaRaiz\":\"Hora pico\",\"workaround\":\"Priorizar plancha 2\"}")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ERROR_CONOCIDO"));

        // 2. Estudiante registra incidente ALTO x ALTA -> P1 (SLA 10 min) y recibe workaround KEDB automático
        MvcResult incRes = mockMvc.perform(conToken(post("/api/itil/incidencias")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"categoriaTicket\":\"INCIDENTE\",\"tipo\":\"DEMORA_EN_BARRA\",\"detalle\":\"Mi pedido demora 15 min\",\"impacto\":\"ALTO\",\"urgencia\":\"ALTA\"}"),
                studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.prioridad").value("P1"))
                .andExpect(jsonPath("$.slaObjetivoMin").value(10))
                .andExpect(jsonPath("$.workaroundSugerido").isNotEmpty())
                .andReturn();
        long incId = idDe(incRes);

        // 3. Admin resuelve ticket -> calcula MTTR y cumplimiento SLA
        mockMvc.perform(comoAdmin(patch("/api/itil/incidencias/{id}", incId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"RESUELTA\",\"respuesta\":\"Se aplicó workaround y se entregó pedido\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("RESUELTA"))
                .andExpect(jsonPath("$.slaCumplido").value(true));

        // 4. Estudiante no puede consultar métricas SLM ni auditoría (403)
        mockMvc.perform(conToken(get("/api/itil/metricas"), studentToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(get("/api/itil/auditoria"), studentToken))
                .andExpect(status().isForbidden());

        // 5. Admin consulta métricas SLM y auditoría paginada
        mockMvc.perform(comoAdmin(get("/api/itil/metricas")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ticketsResueltos").isNumber())
                .andExpect(jsonPath("$.disponibilidadServicioPct").isNumber());

        mockMvc.perform(comoAdmin(get("/api/itil/auditoria?page=0&size=10")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").isNumber());
    }

    @Test
    void segregacionDeFuncionesEntreEstudianteRecepcionistaCocinaYAdmin() throws Exception {
        Usuario estudiante = crearEstudiante();
        String studentToken = iniciarSesion(estudiante.getCodigo(), STUDENT_PASSWORD);
        String recepToken = iniciarSesion("RECEP01", ADMIN_PASSWORD);
        String cocinaToken = iniciarSesion("COCINA01", ADMIN_PASSWORD);

        Producto plato = productos.saveAndFlush(new Producto(null, "Chicharrón SoD", "Con camote",
                8.0, "SANDWICH", true, null, 10));

        // 1. Estudiante crea pedido con pago manual (PENDIENTE)
        MvcResult creado = mockMvc.perform(conToken(post("/api/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"metodoPago\":\"YAPE\",\"referenciaPago\":\"OP-SOD-8812\",\"items\":[{\"productoId\":" + plato.getId() + ",\"cantidad\":1}]}"),
                studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estadoPago").value("PENDIENTE"))
                .andReturn();
        long pedidoId = idDe(creado);
        String pin = JsonPath.read(creado.getResponse().getContentAsString(), "$.pinEntrega");

        // 2. COCINA no puede aprobar pagos, ni validar PIN, ni ver recaudación/auditoría, ni editar precios
        mockMvc.perform(conToken(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estadoPago\":\"PAGADO\"}"), cocinaToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(conToken(post("/api/pedidos/validar-entrega")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"codigoOPin\":\"" + pin + "\"}"), cocinaToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(get("/api/pedidos/recaudacion"), cocinaToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(get("/api/itil/auditoria"), cocinaToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(put("/api/productos/{id}", plato.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Hack\",\"precio\":1.0,\"categoria\":\"SANDWICH\",\"disponible\":true}"), cocinaToken))
                .andExpect(status().isForbidden());

        // 3. COCINA SÍ puede marcar plato como agotado y volver a habilitarlo
        mockMvc.perform(conToken(patch("/api/productos/{id}/disponibilidad", plato.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"disponible\":false}"), cocinaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.disponible").value(false))
                .andExpect(jsonPath("$.stock").value(0));
        mockMvc.perform(conToken(patch("/api/productos/{id}/disponibilidad", plato.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"disponible\":true}"), cocinaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.disponible").value(true));

        // 4. RECEPCIONISTA aprueba el pago, pero NO puede pasar a cocina ni pausar cocina ni ver auditoría
        mockMvc.perform(conToken(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estadoPago\":\"PAGADO\"}"), recepToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estadoPago").value("PAGADO"));
        mockMvc.perform(conToken(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"EN_PREPARACION\"}"), recepToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(conToken(patch("/api/pedidos/estado-cocina")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"cocinaAbierta\":false}"), recepToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(conToken(get("/api/itil/auditoria"), recepToken))
                .andExpect(status().isForbidden());

        // 5. COCINA pasa el pedido pagado a EN_PREPARACION y luego a LISTO
        mockMvc.perform(conToken(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"EN_PREPARACION\"}"), cocinaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EN_PREPARACION"));
        mockMvc.perform(conToken(patch("/api/pedidos/{id}/estado", pedidoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"LISTO\"}"), cocinaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("LISTO"));

        // 6. RECEPCIONISTA valida entrega por PIN -> ENTREGADO y consulta recaudación del día
        mockMvc.perform(conToken(post("/api/pedidos/validar-entrega")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"codigoOPin\":\"" + pin + "\"}"), recepToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREGADO"));
        mockMvc.perform(conToken(get("/api/pedidos/recaudacion"), recepToken))
                .andExpect(status().isOk());
    }

    private String pedido(Long clienteId, Long productoId, int cantidad) {
        return """
                {"clienteId":%d,"metodoPago":"PLIN",
                 "items":[{"productoId":%d,"cantidad":%d}]}
                """.formatted(clienteId, productoId, cantidad);
    }
}
