import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Button, Row, Col, Navbar, Nav, Modal } from 'react-bootstrap';
import LoadingScreen from './LoadingScreen';
import '../styles/Landing.css';
import '../styles/Transitions.css';

const Landing = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [bgReady, setBgReady] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsTopic, setDetailsTopic] = useState('lupa');

  const openDetailsModal = (topic) => {
    setDetailsTopic(topic);
    setShowDetailsModal(true);
  };

  const closeDetailsModal = () => {
    setShowDetailsModal(false);
  };

  useEffect(() => {
    window.requestAnimationFrame(() => setBgReady(true));
    const sectionIds = ['home', 'about', 'inquiry', 'contact'];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 120;
      let current = 'home';

      for (const id of sectionIds) {
        const section = document.getElementById(id);
        if (!section) continue;
        if (scrollPos >= section.offsetTop) {
          current = id;
        }
      }

      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavigation = (path) => {
    setIsLoading(true);
    setTimeout(() => {
      navigate(path);
    }, 1500);
  };

  const easeInOutQuad = (t) => {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };

  const getScrollElement = () => {
    const body = document.body;
    const html = document.documentElement;

    if (body.scrollHeight > body.clientHeight) {
      return body;
    }
    if (html.scrollHeight > html.clientHeight) {
      return html;
    }
    return document.scrollingElement || body;
  };

  const scrollToSection = (sectionId) => {
    const target = document.getElementById(sectionId);
    if (!target) return;

    const scrollElement = getScrollElement();
    const startY = scrollElement.scrollTop || window.pageYOffset;
    const targetY = target.getBoundingClientRect().top + startY - 120;
    const distance = targetY - startY;
    const duration = 700;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeInOutQuad(progress);
      const nextY = startY + distance * eased;

      scrollElement.scrollTo(0, nextY);

      if (elapsed < duration) {
        window.requestAnimationFrame(animate);
      }
    };

    window.requestAnimationFrame(animate);
  };

  const handleNavClick = (event, sectionId) => {
    event.preventDefault();
    setActiveSection(sectionId);
    scrollToSection(sectionId);
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  const backgroundLayers = [
    { id: 'home', image: '/images/bg1.jpg', className: 'bg-home' },
    { id: 'about', image: '/images/bg2.jpg', className: 'bg-about' },
    { id: 'inquiry', image: '/images/bg3.jpg', className: 'bg-inquiry' },
    { id: 'contact', image: '/images/bg4.jpg', className: 'bg-contact' },
  ];

  return (
    <div className="landing-page page-enter" id="home">
      <div className={`landing-backgrounds ${bgReady ? 'ready' : ''}`}>
        {backgroundLayers.map((layer) => (
          <div
            key={layer.id}
            className={`landing-bg-layer ${layer.className} ${activeSection === layer.id ? 'active' : ''}`}
            style={{ backgroundImage: `url('${layer.image}')` }}
          />
        ))}
      </div>
      <Navbar expand="lg" className="landing-navbar" variant="dark">
        <Container fluid>
          <Navbar.Brand className="landing-logo">
            <img src="/images/lupa.png" alt="Lupa logo" className="landing-logo-img" />
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="landing-navbar-nav" />
          <Navbar.Collapse id="landing-navbar-nav">
            <Nav className="landing-nav-links me-auto">
              <Nav.Link
                href="#home"
                active={activeSection === 'home'}
                onClick={(e) => handleNavClick(e, 'home')}
              >
                Home
              </Nav.Link>
              <Nav.Link
                href="#about"
                active={activeSection === 'about'}
                onClick={(e) => handleNavClick(e, 'about')}
              >
                About
              </Nav.Link>
              <Nav.Link
                href="#inquiry"
                active={activeSection === 'inquiry'}
                onClick={(e) => handleNavClick(e, 'inquiry')}
              >
                Inquiry
              </Nav.Link>
              <Nav.Link
                href="#contact"
                active={activeSection === 'contact'}
                onClick={(e) => handleNavClick(e, 'contact')}
              >
                Contact
              </Nav.Link>
            </Nav>
            <div className="landing-nav-buttons">
              <Button 
                variant="outline-light" 
                onClick={() => handleNavigation('/login')}
                className="nav-btn login-nav-btn"
              >
                Login
              </Button>
              <Button 
                variant="light" 
                onClick={() => handleNavigation('/register')}
                className="nav-btn register-nav-btn"
              >
                Sign Up
              </Button>
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <Container fluid className="landing-container">
        <Row className="landing-content">
          <Col lg={10} className="mx-auto">
            <div className="landing-hero">
              <Row className="landing-hero-grid">
                <Col md={12} className="text-center text-lg-start">
                  <div className="hero-copy-stack">
                    <h1 className="landing-title">LoanMoto</h1>
                    <p className="landing-subtitle">Built for LUPA, the Lucena City Parent Association</p>
                    <div>
                      <p className="landing-description">
                        LoanMoto is a loan management system that brings applications, repayments, and member communication into a single accessible hub.
                      </p>
                      <p className="landing-description">
                        It is designed to help your organization stay organized, transparent, and easy to use for administrators and members alike.
                      </p>
                    </div>
                    <div className="hero-points">
                      <div className="hero-point">
                        <span className="hero-point-icon">�</span>
                        Loan workflows in one organized dashboard
                      </div>
                      <div className="hero-point">
                        <span className="hero-point-icon">👥</span>
                        Member access and repayment clarity for everyone
                      </div>
                      <div className="hero-point">
                        <span className="hero-point-icon">🔎</span>
                        Transparent loan records for admins and members
                      </div>
                    </div>
                    <div className="hero-action-row">
                      <Button 
                        variant="light" 
                        size="lg" 
                        onClick={() => handleNavigation('/register')}
                        className="landing-cta-btn"
                      >
                        Get Started with LoanMoto
                      </Button>
                    </div>
                  </div>
                </Col>
              </Row>
              <div className="hero-side-image">
                <img src="/images/header.jpg" alt="LoanMoto dashboard preview" />
              </div>
            </div>
            <section className="about-section" id="about">
              <div className="section-heading">
                <p className="section-kicker">Hangarin</p>
                <h2 className="section-title">Mas malinaw na layunin ng samahan</h2>
                <p className="section-intro">
                  Isang maikling pagtingin sa bisyon, misyon, layunin, values, at estratehiya ng samahan.
                </p>
                <p className="section-intro">
                  Alamin kung paano sinusuportahan ng LUPA ang komunidad ng Lucena at paano pinapasimple ng LoanMoto ang loan workflow ng samahan.
                </p>
                <div className="about-detail-actions">
                  <Button variant="outline-primary" onClick={() => openDetailsModal('lupa')}>
                    More about LUPA
                  </Button>
                  <Button variant="primary" onClick={() => openDetailsModal('loanmoto')}>
                    More about LoanMoto
                  </Button>
                </div>
              </div>

              <Row className="hangarin-grid">
                <Col md={6} className="hangarin-col">
                  <div className="hangarin-card">
                    <div
                      className="image-placeholder image-placeholder-small"
                      style={{ backgroundImage: 'url("/images/stock4.jpg")' }}
                    >
                      <span>Vision</span>
                      <small>Organizational vision</small>
                    </div>
                    <h5>VISION</h5>
                    <p>
                      Maging isang nangunguna at mapagkakatiwalaang samahan na nagtataguyod ng maunlad,
                      matatag, mabilis at tapat na serbisyo upang mapanatili ang tiwala.
                    </p>
                  </div>
                </Col>
                <Col md={6} className="hangarin-col">
                  <div className="hangarin-card">
                    <div
                      className="image-placeholder image-placeholder-small mission-image"
                      style={{ backgroundImage: 'url("/images/stock2.jpg")' }}
                    >
                      <span>Mission Visual</span>
                      <small>Impact in action</small>
                    </div>
                    <h5>MISYON</h5>
                    <p>
                      Maghatid ng kalidad na serbisyo at produkto na tumutugon sa pangangailangan ng samahan
                      at komunidad habang nagsusulong ng positibong pagbabago, pagpapalakas at pag-unlad.
                    </p>
                  </div>
                </Col>
                <Col md={6} className="hangarin-col">
                  <div className="hangarin-card">
                    <div
                      className="image-placeholder image-placeholder-small goal-image"
                      style={{ backgroundImage: 'url("/images/stock3.jpg")' }}
                    >
                      <span>Goal Visual</span>
                      <small>Progress and purpose</small>
                    </div>
                    <h5>LAYUNIN (GOAL)</h5>
                    <p>
                      Ang layunin ng samahan ay makapagbigay tulong o serbisyo sa bawat kasapi para sa pag-unlad
                      ng indibidwal na pangangailangan.
                    </p>
                  </div>
                </Col>
                <Col md={6} className="hangarin-col">
                  <div className="hangarin-card">
                    <h5>VALUES</h5>
                    <ul className="hangarin-list">
                      <li>Pantay-pantay na pagtingin sa bawat kasapi ng samahan.</li>
                      <li>May paggalang at pagkakaisa tungo sa magandang layunin.</li>
                      <li>Responsable na may pananagutan at paniniwala.</li>
                    </ul>
                  </div>
                </Col>
                <Col md={12} className="hangarin-col">
                  <div className="hangarin-card hangarin-card-wide">
                    <h5>ESTRATEHIYA</h5>
                    <ul className="hangarin-list">
                      <li>Bukas na komunikasyon at may magandang pag-uusap sa bawat gawain at plano.</li>
                      <li>Ginagampanan ng bawat isa ang kanilang mga tungkulin.</li>
                      <li>Naiilahad ang mga talaan sa organisadong pamamaraan upang maipahatid sa bawat kasapi ng samahan.</li>
                    </ul>
                  </div>
                </Col>
              </Row>
            </section>

            <Modal show={showDetailsModal} onHide={closeDetailsModal} centered size="lg">
              <Modal.Header closeButton>
                <Modal.Title>
                  {detailsTopic === 'loanmoto' ? 'Details about LoanMoto' : 'Details about LUPA'}
                </Modal.Title>
              </Modal.Header>
              <Modal.Body>
                {detailsTopic === 'loanmoto' ? (
                  <>
                    <p>
                      LoanMoto is built to help LUPA manage member loans in one accessible, transparent hub.
                      It simplifies loan applications, approvals, repayment tracking, and member communication so
                      administrators can focus on service rather than paperwork.
                    </p>
                    <p>
                      The system provides clear repayment schedules, role-based dashboards for admins and members,
                      and quick access to loan histories. This means faster decision-making, fewer errors, and a more
                      trusted loan experience for the whole organization.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      LUPA (Lucena City Parent Association) brings parents, students, and school partners together
                      to create a stronger, more accountable community. Its mission is to promote unity, clear communication,
                      and responsible management of association resources.
                    </p>
                    <p>
                      By supporting cooperative programs, member services, and financial transparency, LUPA helps ensure
                      that every family has access to the support they need while maintaining trust within the organization.
                    </p>
                  </>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onClick={closeDetailsModal}>
                  Close
                </Button>
              </Modal.Footer>
            </Modal>

            <section className="inquiry-section" id="inquiry">
              <div className="section-heading">
                <p className="section-kicker">Inquiry</p>
                <h2 className="section-title">Ask us about membership or support</h2>
                <p className="section-intro">
                  Submit your questions and a member of the LUPA team will get back to you soon.
                </p>
              </div>
              <div className="inquiry-card">
                <form className="inquiry-form">
                  <div className="form-row">
                    <input type="text" placeholder="Your name" className="form-input" />
                    <input type="email" placeholder="Your email" className="form-input" />
                  </div>
                  <textarea rows="5" placeholder="How can we help you?" className="form-input form-textarea"></textarea>
                  <Button variant="primary" type="submit" className="inquiry-submit-btn">
                    Send Inquiry
                  </Button>
                </form>
              </div>
            </section>

            <section className="contact-section" id="contact">
              <div className="section-heading">
                <p className="section-kicker">Contact</p>
                <h2 className="section-title">Get in touch with LUPA and LoanMoto</h2>
                <p className="section-intro">
                  We’re here to help with loan applications, membership questions, and support for your organization.
                </p>
              </div>
              <Row className="contact-grid">
                <Col md={4} className="contact-card-col">
                  <div className="contact-card">
                    <h5>Office Address</h5>
                    <p>
                      LUPA Headquarters<br />
                      Lucena City Parent Association<br />
                      Brgy. 15, Lucena City, Philippines
                    </p>
                  </div>
                </Col>
                <Col md={4} className="contact-card-col">
                  <div className="contact-card">
                    <h5>Email</h5>
                    <p>
                      <a href="mailto:info@lupa-loanmoto.org">info@lupa-loanmoto.org</a><br />
                      <a href="mailto:support@lupa-loanmoto.org">support@lupa-loanmoto.org</a>
                    </p>
                  </div>
                </Col>
                <Col md={4} className="contact-card-col">
                  <div className="contact-card">
                    <h5>Phone</h5>
                    <p>
                      +63 912 345 6789<br />
                      +63 998 765 4321
                    </p>
                  </div>
                </Col>
              </Row>
            </section>

          </Col>
        </Row>
      </Container>
      <footer className="landing-footer">
        <Container fluid>
          <Row className="align-items-center">
            <Col md={6} className="footer-branding">
              <strong>LoanMoto</strong> — Built for LUPA to simplify loan workflows and member support.
            </Col>
            <Col md={6} className="footer-links text-md-end">
              <a href="#home" onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}>Home</a>
              <a href="#about" onClick={(e) => { e.preventDefault(); scrollToSection('about'); }}>About</a>
              <a href="#inquiry" onClick={(e) => { e.preventDefault(); scrollToSection('inquiry'); }}>Inquiry</a>
              <a href="#contact" onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }}>Contact</a>
            </Col>
          </Row>
        </Container>
      </footer>
    </div>
  );
};

export default Landing;
