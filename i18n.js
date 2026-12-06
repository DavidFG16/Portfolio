/* ===========================
   INTERNATIONALIZATION (i18n)
   =========================== */
const translations = {
  en: {
    // Nav
    navAbout: 'About',
    navExperience: 'Experience',
    navProjects: 'Projects',
    navSkills: 'Skills',
    navContact: 'Contact',

    // Hero
    heroBadge: 'Available for opportunities',
    heroTitle: 'DevOps & Cloud <span class="highlight">Engineer</span>',
    heroSubtitle: 'DevOps & Cloud-focused Software Developer building automated infrastructure, resilient CI/CD pipelines, and scalable cloud architectures.',
    heroSupport: 'I design systems that deploy faster, scale smarter, and run reliably.',
    heroBtn1: 'View Projects',
    heroBtn2: 'View CV',

    // About
    aboutLabel: 'Get to know me',
    aboutTitle: 'About Me',
    aboutP1: "I'm David Gamboa, a passionate Software Developer with a deep focus on DevOps and Cloud Engineering. My journey in tech started with a Technical High School Diploma in Computer Systems, and has since evolved into building real-world infrastructure solutions.",
    aboutP2: "I thrive on automating processes, designing scalable cloud architectures, and streamlining deployment pipelines. From configuring CI/CD workflows to orchestrating containerized applications, I'm driven by the challenge of making infrastructure reliable, efficient, and elegant.",
    aboutCloud: 'Cloud',
    aboutCloudDesc: 'AWS & Cloud Architecture',
    aboutAutomation: 'Automation',
    aboutAutomationDesc: 'Scripts & Workflows',
    aboutCICD: 'CI/CD',
    aboutCICDDesc: 'Pipelines & Delivery',
    aboutIaC: 'Infrastructure as Code',
    aboutIaCDesc: 'Terraform & Provisioning',

    // Experience
    expLabel: 'My Journey',
    expTitle: 'Experience',
    expCampusRole: 'Software Developer (Student)',
    expCampusTime: 'November 2024 — October 2025',
    expCampusDesc: 'Worked in structured learning environments designed to simulate real-world software development teams. Focused primarily on software development while collaborating on projects that involved backend logic, APIs, and modern web technologies.<br><br>Additionally gained exposure to DevOps practices by working with tools such as Docker and GitHub Actions to containerize applications and automate basic CI/CD workflows, building a foundation in modern development and deployment processes.',
    expQuiltRole: 'Junior DevOps Engineer',
    expQuiltTime: 'April 2026 — Present',
    expGlobantRole: 'DevOps Trainee',
    expGlobantTime: 'April 2025 — April 2026',
    expGlobantDesc: 'Started working in real cloud environments and participating in production-level infrastructure and deployment workflows. Gaining practical experience with DevOps practices, infrastructure automation, and CI/CD pipelines while contributing to improving deployment processes and operational efficiency in a professional enterprise setting.',
    expCertBtn: 'Certificate',
    expCurrentTag: 'Current',

    // Projects
    projLabel: 'Featured Work',
    projTitle: 'Projects',
    projSubtitle: 'Real-world cloud infrastructure and automation solutions',
    proj1Desc: 'Infrastructure automation project that deploys a scalable architecture using EC2, Application Load Balancer, and Boto3 scripting.',
    proj2Desc: 'CI/CD pipeline that builds and pushes Docker images to AWS ECR using GitHub Actions for automated container registry management.',
    proj3Title: 'DevOps Portfolio Website',
    proj3Desc: 'This is my personal portfolio built without frontend frameworks, focused on performance, clean design, and real-world DevOps practices. The project is containerized using Docker and automated with CI/CD pipelines, demonstrating how a simple static site can be transformed into a deployable system.',
    projGithub: 'View on GitHub',
    projCode: 'View on GitHub',

    // Skills
    skillsLabel: 'Tech Stack',
    skillsTitle: 'Skills',
    skillsSubtitle: 'Technologies I work with to build and deploy infrastructure',
    skillsCatDevops: 'DevOps',
    skillsCatDev: 'Development',
    skillsCatOther: 'Others',

    // Contact
    contactLabel: "Let's Connect",
    contactTitle: 'Contact',
    contactSubtitle: 'Have a project or opportunity? Feel free to reach out',
    contactName: 'Name',
    contactEmail: 'Email',
    contactMessage: 'Message',
    contactNamePh: 'Your name',
    contactEmailPh: 'your@email.com',
    contactMessagePh: 'Tell me about your project or idea...',
    contactBtn: 'Send Message',
    contactBtnSending: 'Sending...',
    contactToastSuccess: '✓ Message sent successfully!',
    contactToastError: '✕ Something went wrong. Please try again.',
    contactHelper: 'I usually reply within 24 hours',

    // Behind the Scenes
    btsLabel: "How It's Built",
    btsTitle: 'Behind the Scenes',
    btsSubtitle: "This portfolio is more than a static site. Here's the DevOps pipeline behind it.",
    btsStep1: 'Code',
    btsStep1Desc: 'HTML, CSS & JS pushed to GitHub',
    btsStep2: 'Docker',
    btsStep2Desc: 'Containerized with Nginx Alpine',
    btsStep3: 'CI/CD',
    btsStep3Desc: 'GitHub Actions builds & pushes',
    btsStep4: 'Live',
    btsStep4Desc: 'Deployed and running on the web',

    // Footer
    footerText: '© 2025 David Gamboa. All Rights Reserved.',
    footerWhatsApp: 'Contact me on WhatsApp',

    // Bento / new UI (redesign)
    skipLink: 'Skip to content',
    ariaLangToggle: 'Toggle language',
    ariaMenu: 'Menu',
    ariaBackToTop: 'Back to top',
    statExperience: 'Experiences',
    statProjects: 'Projects',
    statSkills: 'Technologies',
    bentoNowLabel: 'Currently at',
    bentoTimeLabel: 'Local time',
    bentoTimeZone: 'Colombia · GMT−5',
    bentoStackCount: 'technologies',
    bentoLinksLabel: 'Find me online',
    bentoCvLabel: 'Résumé',
    bentoCvDesc: 'PDF in your selected language',
    projScrollHint: 'Scroll to explore',
    contactDirect: 'Or reach me directly',
  },

  es: {
    // Nav
    navAbout: 'Sobre mí',
    navExperience: 'Experiencia',
    navProjects: 'Proyectos',
    navSkills: 'Habilidades',
    navContact: 'Contacto',

    // Hero
    heroBadge: 'Disponible para oportunidades',
    heroTitle: 'DevOps & Cloud <span class="highlight">Engineer</span>',
    heroSubtitle: 'Desarrollador de Software enfocado en DevOps y Cloud, construyendo infraestructura automatizada, pipelines CI/CD resilientes y arquitecturas escalables.',
    heroSupport: 'Diseño sistemas que se despliegan más rápido, escalan mejor y se ejecutan de manera confiable.',
    heroBtn1: 'Ver Proyectos',
    heroBtn2: 'Ver CV',

    // About
    aboutLabel: 'Conóceme',
    aboutTitle: 'Sobre Mí',
    aboutP1: 'Soy David Gamboa, un apasionado Desarrollador de Software con un profundo enfoque en DevOps e Ingeniería Cloud. Mi camino en la tecnología comenzó con un Diploma Técnico de Bachillerato en Sistemas Informáticos, y desde entonces ha evolucionado hacia la construcción de soluciones de infraestructura del mundo real.',
    aboutP2: 'Disfruto automatizando procesos, diseñando arquitecturas cloud escalables y optimizando pipelines de despliegue. Desde configurar flujos de trabajo CI/CD hasta orquestar aplicaciones en contenedores, me impulsa el desafío de hacer que la infraestructura sea confiable, eficiente y elegante.',
    aboutCloud: 'Cloud',
    aboutCloudDesc: 'AWS y Arquitectura Cloud',
    aboutAutomation: 'Automatización',
    aboutAutomationDesc: 'Scripts y Flujos de Trabajo',
    aboutCICD: 'CI/CD',
    aboutCICDDesc: 'Pipelines y Entrega',
    aboutIaC: 'Infrastructure as Code',
    aboutIaCDesc: 'Terraform y Aprovisionamiento',

    // Experience
    expLabel: 'Mi Trayectoria',
    expTitle: 'Experiencia',
    expCampusRole: 'Desarrollador de Software (Estudiante)',
    expCampusTime: 'Noviembre 2024 — Octubre 2025',
    expCampusDesc: 'Trabajé en entornos de aprendizaje estructurados diseñados para simular equipos de desarrollo de software del mundo real. Me enfoqué principalmente en el desarrollo de software mientras colaboraba en proyectos que involucraban lógica backend, APIs y tecnologías web modernas.<br><br>Adicionalmente, obtuve exposición a prácticas DevOps trabajando con herramientas como Docker y GitHub Actions para contenedorizar aplicaciones y automatizar flujos de trabajo CI/CD básicos, construyendo una base en procesos modernos de desarrollo y despliegue.',
    expQuiltRole: 'Junior DevOps Engineer',
    expQuiltTime: 'Abril 2026 — Presente',
    expGlobantRole: 'Practicante DevOps',
    expGlobantTime: 'Abril 2025 — Abril 2026',
    expGlobantDesc: 'Comencé a trabajar en entornos reales de la nube y a participar en flujos de trabajo de infraestructura y despliegue a nivel de producción. Obteniendo experiencia práctica con prácticas DevOps, automatización de infraestructura y pipelines CI/CD mientras contribuyo a mejorar los procesos de despliegue y la eficiencia operativa en un entorno empresarial profesional.',
    expCertBtn: 'Certificado',
    expCurrentTag: 'Actual',

    // Projects
    projLabel: 'Trabajo Destacado',
    projTitle: 'Proyectos',
    projSubtitle: 'Soluciones reales de infraestructura cloud y automatización',
    proj1Desc: 'Proyecto de automatización de infraestructura que despliega una arquitectura escalable utilizando EC2, Application Load Balancer y scripts Boto3.',
    proj2Desc: 'Pipeline CI/CD que construye y sube imágenes Docker a AWS ECR usando GitHub Actions para la gestión automatizada del registro de contenedores.',
    proj3Title: 'Portafolio Web DevOps',
    proj3Desc: 'Este es mi portafolio personal construido sin frameworks frontend, enfocado en rendimiento, diseño limpio y prácticas reales de DevOps. El proyecto está contenerizado usando Docker y automatizado con pipelines de CI/CD, demostrando cómo un sitio estático simple puede transformarse en un sistema desplegable.',
    projGithub: 'Ver en GitHub',
    projCode: 'Ver en GitHub',

    // Skills
    skillsLabel: 'Stack Tecnológico',
    skillsTitle: 'Habilidades',
    skillsSubtitle: 'Tecnologías que uso para construir y desplegar infraestructura',
    skillsCatDevops: 'DevOps',
    skillsCatDev: 'Desarrollo',
    skillsCatOther: 'Otros',

    // Contact
    contactLabel: 'Conectemos',
    contactTitle: 'Contacto',
    contactSubtitle: '¿Tienes un proyecto u oportunidad? No dudes en escribirme',
    contactName: 'Nombre',
    contactEmail: 'Correo Electrónico',
    contactMessage: 'Mensaje',
    contactNamePh: 'Tu nombre',
    contactEmailPh: 'tu@correo.com',
    contactMessagePh: 'Cuéntame sobre tu proyecto o idea...',
    contactBtn: 'Enviar Mensaje',
    contactBtnSending: 'Enviando...',
    contactToastSuccess: '✓ ¡Mensaje enviado con éxito!',
    contactToastError: '✕ Algo salió mal. Por favor, inténtalo de nuevo.',
    contactHelper: 'Normalmente respondo en menos de 24 horas',

    // Behind the Scenes
    btsLabel: 'Cómo Está Hecho',
    btsTitle: 'Detrás de Escena',
    btsSubtitle: 'Este portafolio es más que un sitio estático. Así funciona el pipeline DevOps detrás de él.',
    btsStep1: 'Código',
    btsStep1Desc: 'HTML, CSS y JS subidos a GitHub',
    btsStep2: 'Docker',
    btsStep2Desc: 'Contenedorizado con Nginx Alpine',
    btsStep3: 'CI/CD',
    btsStep3Desc: 'GitHub Actions construye y publica',
    btsStep4: 'En Línea',
    btsStep4Desc: 'Desplegado y corriendo en la web',

    // Footer
    footerText: '© 2026 David Gamboa. Todos los derechos reservados.',
    footerWhatsApp: 'Contáctame por WhatsApp',

    // Bento / nueva UI (rediseño)
    skipLink: 'Saltar al contenido',
    ariaLangToggle: 'Cambiar idioma',
    ariaMenu: 'Menú',
    ariaBackToTop: 'Volver arriba',
    statExperience: 'Experiencias',
    statProjects: 'Proyectos',
    statSkills: 'Tecnologías',
    bentoNowLabel: 'Actualmente en',
    bentoTimeLabel: 'Hora local',
    bentoTimeZone: 'Colombia · GMT−5',
    bentoStackCount: 'tecnologías',
    bentoLinksLabel: 'Encuéntrame en línea',
    bentoCvLabel: 'Hoja de vida',
    bentoCvDesc: 'PDF en el idioma seleccionado',
    projScrollHint: 'Desplázate para explorar',
    contactDirect: 'O escríbeme directamente',
  },
};
