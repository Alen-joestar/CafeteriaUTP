package com.utp.cafeteria.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.utp.cafeteria.repository.UsuarioRepository;
import com.utp.cafeteria.security.JwtAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public UserDetailsService userDetailsService(UsuarioRepository usuarios) {
        return identificador -> usuarios.buscarPorIdentificador(identificador)
                .map(usuario -> User.withUsername(usuario.getCodigo())
                        .password(usuario.getPassword())
                        .roles(usuario.getRol())
                        .build())
                .orElseThrow(() -> new org.springframework.security.core.userdetails.UsernameNotFoundException(
                        "Usuario no encontrado"));
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins:http://localhost:4200,http://127.0.0.1:4200}") String allowedOrigins) {
        CorsConfiguration config = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationFilter jwtFiltro) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/registro").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                        .requestMatchers(HttpMethod.PATCH, "/api/auth/password").authenticated()
                        .requestMatchers("/api/preferencias/**").authenticated()
                        .requestMatchers("/api/pagos/**").authenticated()

                        .requestMatchers(HttpMethod.GET, "/api/productos/*/kardex").hasRole("CAFETERIA")
                        .requestMatchers(HttpMethod.GET, "/api/productos", "/api/productos/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/catalogo/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/eventos", "/api/eventos/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/pedidos/monitor-barra", "/api/pedidos/estado-cocina", "/api/pedidos/verificar-qr").permitAll()

                        .requestMatchers("/api/usuarios", "/api/usuarios/**").hasRole("CAFETERIA")
                        .requestMatchers(HttpMethod.PATCH, "/api/productos/*/disponibilidad").hasAnyRole("CAFETERIA", "COCINA")
                        .requestMatchers(HttpMethod.POST, "/api/productos", "/api/productos/**").hasRole("CAFETERIA")
                        .requestMatchers(HttpMethod.PUT, "/api/productos/**").hasRole("CAFETERIA")
                        .requestMatchers(HttpMethod.DELETE, "/api/productos/**").hasRole("CAFETERIA")
                        .requestMatchers(HttpMethod.GET, "/api/pedidos/recaudacion").hasAnyRole("CAFETERIA", "RECEPCIONISTA")
                        .requestMatchers(HttpMethod.POST, "/api/pedidos/validar-entrega").hasAnyRole("CAFETERIA", "RECEPCIONISTA")
                        .requestMatchers(HttpMethod.PATCH, "/api/pedidos/estado-cocina").hasAnyRole("CAFETERIA", "COCINA")
                        .requestMatchers(HttpMethod.PATCH, "/api/pedidos/*/incidencia/resolver").hasAnyRole("CAFETERIA", "RECEPCIONISTA")
                        .requestMatchers(HttpMethod.PUT, "/api/pedidos/**").hasRole("CAFETERIA")
                        .requestMatchers(HttpMethod.DELETE, "/api/pedidos/**").hasRole("CAFETERIA")

                        .requestMatchers(HttpMethod.GET, "/api/pedidos", "/api/pedidos/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/pedidos", "/api/pedidos/**").authenticated()
                        .requestMatchers(HttpMethod.PATCH, "/api/pedidos/**").authenticated()

                        .requestMatchers(HttpMethod.GET, "/api/itil/incidencias").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/itil/incidencias").authenticated()
                        .requestMatchers(HttpMethod.PATCH, "/api/itil/incidencias/**").hasAnyRole("CAFETERIA", "RECEPCIONISTA")
                        .requestMatchers(HttpMethod.GET, "/api/itil/problemas").hasAnyRole("CAFETERIA", "RECEPCIONISTA")
                        .requestMatchers("/api/itil/**").hasRole("CAFETERIA")

                        .anyRequest().denyAll())

                .addFilterBefore(jwtFiltro, UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(ex -> ex.accessDeniedHandler((request, response, accessDeniedException) -> {
                    response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write(
                            "{\"error\":\"Acceso denegado: tu rol no cuenta con permisos para realizar esta acción.\"}");
                }))
                .headers(h -> h.frameOptions(frame -> frame.sameOrigin()));

        return http.build();
    }
}
