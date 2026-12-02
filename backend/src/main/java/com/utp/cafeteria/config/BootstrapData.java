package com.utp.cafeteria.config;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.utp.cafeteria.model.ProblemaConocido;
import com.utp.cafeteria.model.Producto;
import com.utp.cafeteria.model.Usuario;
import com.utp.cafeteria.repository.ProblemaConocidoRepository;
import com.utp.cafeteria.repository.ProductoRepository;
import com.utp.cafeteria.repository.UsuarioRepository;

@Component
public class BootstrapData implements CommandLineRunner {
    private final UsuarioRepository usuarios;
    private final ProductoRepository productos;
    private final ProblemaConocidoRepository problemas;
    private final PasswordEncoder passwordEncoder;
    private final String adminPassword;
    private final boolean seedProductos;

    public BootstrapData(UsuarioRepository usuarios, ProductoRepository productos, PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.admin-password:}") String adminPassword,
            @Value("${app.bootstrap.seed-productos:true}") boolean seedProductos) {
        this(usuarios, productos, null, passwordEncoder, adminPassword, seedProductos);
    }

    @Autowired
    public BootstrapData(UsuarioRepository usuarios, ProductoRepository productos, ProblemaConocidoRepository problemas,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.admin-password:}") String adminPassword,
            @Value("${app.bootstrap.seed-productos:true}") boolean seedProductos) {
        this.usuarios = usuarios;
        this.productos = productos;
        this.problemas = problemas;
        this.passwordEncoder = passwordEncoder;
        this.adminPassword = adminPassword;
        this.seedProductos = seedProductos;
    }

    @Override
    public void run(String... args) {
        inicializarAdmin();
        if (seedProductos) {
            inicializarProductos();
        }
        inicializarKedb();
    }

    private void inicializarKedb() {
        if (problemas == null || problemas.count() > 0) {
            return;
        }
        ProblemaConocido p1 = new ProblemaConocido();
        p1.setCodigo("PRB-0001");
        p1.setTitulo("Congestión en plancha durante cambio de turno (10:00 - 10:30)");
        p1.setTipoIncidenteRelacionado("DEMORA_EN_BARRA");
        p1.setCausaRaiz("Acumulación simultánea de pedidos de sandwiches calientes en el recreo principal.");
        p1.setWorkaround("Priorizar el boleto en plancha secundaria, avisar al estudiante por barra y ofrecer refresco de cortesía si supera 12 min.");
        p1.setEstado("ERROR_CONOCIDO");
        p1.setFechaCreacion(LocalDateTime.now());

        ProblemaConocido p2 = new ProblemaConocido();
        p2.setCodigo("PRB-0002");
        p2.setTitulo("Omisión de sobres de cremas o adicionales en empaque rápido");
        p2.setTipoIncidenteRelacionado("PEDIDO_INCOMPLETO");
        p2.setCausaRaiz("Etiqueta de cremas revisada parcialmente durante despacho en hora pico.");
        p2.setWorkaround("Entregar inmediatamente los sobres/adicionales faltantes en mostrador sin cola y verificar el ticket impreso.");
        p2.setEstado("ERROR_CONOCIDO");
        p2.setFechaCreacion(LocalDateTime.now());

        problemas.saveAll(List.of(p1, p2));
    }

    private void inicializarAdmin() {
        if (adminPassword == null || adminPassword.length() < 8) {
            throw new IllegalStateException(
                    "Configura CAFETERIA_ADMIN_PASSWORD con al menos 8 caracteres para crear el administrador inicial");
        }

        if (usuarios.findByCodigo("ADMIN").isEmpty()) {
            Usuario admin = new Usuario(null, "ADMIN", "admin@cafeteria.local", "Administrador de Cafetería",
                    passwordEncoder.encode(adminPassword), "CAFETERIA");
            usuarios.save(admin);
        }

        if (usuarios.findByCodigo("U2303001").isEmpty()) {
            Usuario estudiante = new Usuario(null, "U2303001", "u2303001@utp.edu.pe", "Carlos Pérez",
                    passwordEncoder.encode(adminPassword), "ESTUDIANTE");
            usuarios.save(estudiante);
        }

        if (usuarios.findByCodigo("COCINA01").isEmpty()) {
            Usuario cocina = new Usuario(null, "COCINA01", "cocina@cafeteria.local", "Personal de Cocina",
                    passwordEncoder.encode(adminPassword), "COCINA");
            usuarios.save(cocina);
        }

        if (usuarios.findByCodigo("RECEP01").isEmpty()) {
            Usuario recepcion = new Usuario(null, "RECEP01", "recepcion@cafeteria.local", "Recepción y Caja",
                    passwordEncoder.encode(adminPassword), "RECEPCIONISTA");
            usuarios.save(recepcion);
        }
    }

    private void inicializarProductos() {
        if (productos.count() > 0) {
            return;
        }
        List<Producto> catalogoInicial = List.of(
                new Producto(null, "Pan con pollo", "Clásico sandwich con pollo deshilachado y cremas", 4.0, "SANDWICH", true,
                        "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80", 30),
                new Producto(null, "Pan con pollo al horno", "Sandwich con trozos de pollo al horno jugoso", 4.0, "SANDWICH", true,
                        "https://images.unsplash.com/photo-1554433607-66b5efe9d304?auto=format&fit=crop&w=600&q=80", 25),
                new Producto(null, "Hamburguesa", "Hamburguesa clásica de carne con papas al hilo y cremas", 7.0, "SANDWICH", true,
                        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80", 20),
                new Producto(null, "Chicharrón", "Sandwich de chicharrón con camote y salsa criolla", 8.0, "SANDWICH", true,
                        "https://images.unsplash.com/photo-1619860860774-1e2e17343432?auto=format&fit=crop&w=600&q=80", 15),
                new Producto(null, "Papa rellena", "Papa rellena tradicional de carne con sarsa criolla", 3.5, "ANTOJITOS", true,
                        "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80", 25),
                new Producto(null, "Empanada de pollo", "Empanada horneada rellena de pollo", 4.0, "ANTOJITOS", true,
                        "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80", 30),
                new Producto(null, "Alitas broaster", "Porción de alitas crocantes acompañadas de papas", 8.0, "ANTOJITOS", true,
                        "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=600&q=80", 20),
                new Producto(null, "Café pasado", "Café pasado caliente tradicional", 3.0, "BEBIDAS", true,
                        "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80", 40),
                new Producto(null, "Refresco", "Vaso de refresco natural helado", 1.5, "BEBIDAS", true,
                        "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80", 50),
                new Producto(null, "Alfajor", "Alfajor relleno con abundante manjar blanco", 2.0, "ENDULZATE", true,
                        "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=600&q=80", 35),
                new Producto(null, "Mazamorra", "Porción de mazamorra morada tradicional", 3.0, "ENDULZATE", true,
                        "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80", 25)
        );
        productos.saveAll(catalogoInicial);
    }
}
