import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

        // ========================================================
        // 0. DYNAMIC BODY HEIGHT & MOBILE DETECTION
        // ========================================================
        const NUM_SECTIONS = 7; // hero, problem, tech, yield, apps, partners, team, contact = 7 transitions
        const SECTION_SCROLL_MULTIPLIER = 1.4; // scroll distance per section in vh
        const MOBILE_FLOW_BREAKPOINT = 900;

        function isMobileFlow() {
            return window.innerWidth <= MOBILE_FLOW_BREAKPOINT;
        }

        function computeBodyHeight() {
            return Math.round(window.innerHeight * NUM_SECTIONS * SECTION_SCROLL_MULTIPLIER);
        }

        function setBodyHeight() {
            if (isMobileFlow()) {
                document.body.style.height = '';
            } else {
                document.body.style.height = computeBodyHeight() + 'px';
            }
            ScrollTrigger.refresh();
        }

        // ========================================================
        // 1. THREE.JS: THE EXFOLIATION ENGINE
        // ========================================================
        const container = document.getElementById('webgl-container');
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.appendChild(renderer.domElement);

        const waferMaterial = new THREE.MeshStandardMaterial({
            color: 0x050810,
            metalness: 0.9,
            roughness: 0.1,
            side: THREE.DoubleSide
        });

        const glowingEdgeMaterial = new THREE.LineBasicMaterial({ 
            color: 0x00FFFF, 
            transparent: true, 
            opacity: 0.5 
        });

        const waferGeometry = new THREE.CylinderGeometry(5, 5, 0.2, 64);
        const edgeGeometry = new THREE.EdgesGeometry(waferGeometry);
        
        const waferGroup = new THREE.Group();
        const wafers = [];
        const numWafers = 10; 

        for (let i = 0; i < numWafers; i++) {
            const mesh = new THREE.Mesh(waferGeometry, waferMaterial);
            const edges = new THREE.LineSegments(edgeGeometry, glowingEdgeMaterial);
            mesh.add(edges);
            mesh.position.y = (i - numWafers/2) * 0.21; 
            wafers.push(mesh);
            waferGroup.add(mesh);
        }

        scene.add(waferGroup);
        waferGroup.rotation.x = Math.PI / 4; 

        const beamGeometry = new THREE.CylinderGeometry(0.2, 0.2, 40, 16);
        const beamMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x00FFFF, 
            transparent: true, 
            opacity: 0, 
            blending: THREE.AdditiveBlending 
        });
        const particleBeam = new THREE.Mesh(beamGeometry, beamMaterial);
        particleBeam.position.y = 20; 
        scene.add(particleBeam);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);
        
        const spotLight = new THREE.SpotLight(0x00FFFF, 5);
        spotLight.position.set(10, 20, 10);
        spotLight.angle = Math.PI / 4;
        spotLight.penumbra = 0.5;
        scene.add(spotLight);

        // Responsive Camera Distance
        function updateCameraZ() {
            if (isMobileFlow()) {
                camera.position.set(0, 0, 35); // Pull camera back further on mobile/tablet
            } else {
                camera.position.set(0, 0, 25);
            }
        }
        updateCameraZ();

        function animate() {
            requestAnimationFrame(animate);
            waferGroup.rotation.y += 0.002;
            renderer.render(scene, camera);
        }
        animate();

        // Debounced resize handler — ignore mobile address-bar height changes
        let lastWindowWidth = window.innerWidth;
        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                const widthChanged = window.innerWidth !== lastWindowWidth;
                if (isMobileFlow() && !widthChanged) {
                    return;
                }
                lastWindowWidth = window.innerWidth;
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
                updateCameraZ();
                if (!isMobileFlow()) {
                    setBodyHeight();
                } else {
                    document.body.style.height = '';
                    ScrollTrigger.refresh();
                }
            }, 150);
        });

        // ========================================================
        // 2. GSAP: THE SCROLL NARRATIVE TIMELINE
        // ========================================================
        
        const sysPhase = document.getElementById('sys-phase');
        const beamEnergy = document.getElementById('beam-energy');

        function setActiveNav(navId) {
            document.querySelectorAll('.nav-links a').forEach(el => el.classList.remove('nav-active'));
            if (navId) {
                const activeLink = document.getElementById(navId);
                if (activeLink) activeLink.classList.add('nav-active');
            }
        }

        function updateTelemetryHUD(progress) {
            beamEnergy.innerText = (progress * 14.5).toFixed(1) + " TeV";
            const navHome = document.getElementById('nav-home');
            if (navHome) {
                navHome.style.display = progress > 0.02 ? '' : 'none';
            }
        }

        const mm = gsap.matchMedia();

        // DESKTOP: Fixed scrollytelling experience (> 900px)
        mm.add("(min-width: 901px)", () => {
            setBodyHeight();
            gsap.set('.data-section:not(#sec-hero)', { opacity: 0, y: 50 });
            gsap.set('#sec-hero', { opacity: 1, y: 0 });

            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: document.body,
                    start: "top top",
                    end: "bottom bottom",
                    scrub: 1.5,
                    onUpdate: (self) => updateTelemetryHUD(self.progress)
                }
            });

            function swapUI(outId, inId, phaseText, navId, prevPhaseText, prevNavId) {
                tl.to(outId, { opacity: 0, y: -50, duration: 0.8, ease: "power2.in" })
                  .set(outId, { className: "data-section" })
                  .set(inId, { className: "data-section active" })
                  .fromTo(inId,
                      { opacity: 0, y: 50 },
                      {
                          opacity: 1,
                          y: 0,
                          duration: 0.8,
                          ease: "power2.out",
                          onStart: () => {
                              sysPhase.innerText = phaseText;
                              setActiveNav(navId);
                          },
                          onReverseComplete: () => {
                              sysPhase.innerText = prevPhaseText;
                              setActiveNav(prevNavId);
                          }
                      }
                  );
            }

            const crystalShiftX = 5;

            // PHASE 1: Hero -> Problem
            tl.to(waferGroup.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 3, ease: "power1.inOut" }, 0)
              .to(waferGroup.position, { x: crystalShiftX, duration: 3, ease: "power1.inOut" }, 0);
            swapUI("#sec-hero", "#sec-problem", "ANALYZING BULK CRYSTAL", "nav-products", "AWAITING SEQUENCE", "nav-home");

            // PHASE 2: Problem -> Tech
            tl.to(waferGroup.position, { x: -crystalShiftX, duration: 3, ease: "power1.inOut" }, "+=0.2")
              .to(particleBeam.material, { opacity: 0.8, duration: 0.5 }, "-=2")
              .to(particleBeam.position, { y: 0, duration: 1.5, ease: "power4.in" }, "-=1.5")
              .to(spotLight, { intensity: 50, duration: 0.5, yoyo: true, repeat: 1 }, "-=0.5")
              .to(particleBeam.material, { opacity: 0, duration: 0.5 });
            swapUI("#sec-problem", "#sec-tech", "ION-IMPLANTATION ACTIVE", "nav-tech", "ANALYZING BULK CRYSTAL", "nav-products");

            // PHASE 3: Tech -> Yield
            tl.to(waferGroup.position, { x: 4, duration: 3, ease: "power2.inOut" }, "+=0.2")
              .to(waferGroup.rotation, { x: 0, duration: 3, ease: "power2.inOut" }, "-=3");

            wafers.forEach((wafer, i) => {
                const spreadDistance = (i - numWafers / 2) * 2.5;
                tl.to(wafer.position, { y: spreadDistance, duration: 3, ease: "back.out(1.5)" }, "-=3");
            });
            swapUI("#sec-tech", "#sec-yield", "EXFOLIATION COMPLETE : 10X MULTIPLIER", "nav-tech", "ION-IMPLANTATION ACTIVE", "nav-tech");

            // PHASE 4: Yield -> Apps
            tl.to(waferGroup.position, { x: -8, z: 15, duration: 3, ease: "power1.inOut" }, "+=0.2")
              .to(waferGroup.rotation, { x: Math.PI / 2, y: Math.PI / 8, duration: 3, ease: "power1.inOut" }, "-=3");
            swapUI("#sec-yield", "#sec-apps", "DEPLOYING TO FOUNDRY", "nav-apps", "EXFOLIATION COMPLETE : 10X MULTIPLIER", "nav-tech");

            // PHASE 5: Apps -> Partners
            tl.to(waferGroup.position, { x: 0, y: 0, z: -15, duration: 3, ease: "power2.inOut" }, "+=0.2")
              .to(waferGroup.rotation, { x: Math.PI / 2, y: 0, z: Math.PI / 2, duration: 3, ease: "power2.inOut" }, "-=3");

            wafers.forEach((wafer, i) => {
                const rackDistance = (i - numWafers / 2) * 1.5;
                tl.to(wafer.position, { y: rackDistance, duration: 3, ease: "power2.inOut" }, "-=3");
            });
            swapUI("#sec-apps", "#sec-partners", "INTEGRATION PROTOCOL INITIATED", "nav-partners", "DEPLOYING TO FOUNDRY", "nav-apps");

            // PHASE 6: Partners -> Team (Leadership)
            tl.to(waferGroup.rotation, { y: Math.PI, duration: 3, ease: "power1.inOut" }, "+=0.2")
              .to(waferGroup.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 3, ease: "power1.inOut" }, "-=3");
            swapUI("#sec-partners", "#sec-team", "ACCESSING LEADERSHIP NODE", "nav-investors", "INTEGRATION PROTOCOL INITIATED", "nav-partners");

            // PHASE 7: Team -> Contact
            tl.to(waferGroup.rotation, { x: 0, y: 0, z: 0, duration: 3, ease: "power2.inOut" }, "+=0.2")
              .to(waferGroup.position, { z: -5, duration: 3, ease: "power2.inOut" }, "-=3");
            swapUI("#sec-team", "#sec-contact", "AWAITING USER INPUT", "nav-contact", "ACCESSING LEADERSHIP NODE", "nav-investors");

            tl.to({}, { duration: 0.5 });

            return () => {
                document.body.style.height = '';
            };
        });

        // MOBILE & TABLET: Natural document flow with 3D-only background scrub (<= 900px)
        mm.add("(max-width: 900px)", () => {
            document.body.style.height = '';
            gsap.set('.data-section', { clearProps: 'opacity,transform,y' });

            const tl3d = gsap.timeline({
                scrollTrigger: {
                    trigger: '#ui-layer',
                    start: "top top",
                    end: "bottom bottom",
                    scrub: 0.5,
                    onUpdate: (self) => updateTelemetryHUD(self.progress)
                }
            });

            // 3D-only animation phases (wafer stays horizontally centered)
            tl3d.to(waferGroup.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 3, ease: "power1.inOut" }, 0)
                .to(waferGroup.position, { x: 0, duration: 3, ease: "power1.inOut" }, 0)
                .to(particleBeam.material, { opacity: 0.8, duration: 0.5 }, "+=0.5")
                .to(particleBeam.position, { y: 0, duration: 1.5, ease: "power4.in" }, "-=0.2")
                .to(spotLight, { intensity: 50, duration: 0.5, yoyo: true, repeat: 1 }, "-=0.5")
                .to(particleBeam.material, { opacity: 0, duration: 0.5 })
                .to(waferGroup.rotation, { x: 0, duration: 3, ease: "power2.inOut" }, "+=0.2");

            wafers.forEach((wafer, i) => {
                const spreadDistance = (i - numWafers / 2) * 2.5;
                tl3d.to(wafer.position, { y: spreadDistance, duration: 3, ease: "back.out(1.5)" }, "-=3");
            });

            tl3d.to(waferGroup.position, { x: 0, z: 15, duration: 3, ease: "power1.inOut" }, "+=0.2")
                .to(waferGroup.rotation, { x: Math.PI / 2, y: Math.PI / 8, duration: 3, ease: "power1.inOut" }, "-=3")
                .to(waferGroup.position, { x: 0, y: 0, z: -15, duration: 3, ease: "power2.inOut" }, "+=0.2")
                .to(waferGroup.rotation, { x: Math.PI / 2, y: 0, z: Math.PI / 2, duration: 3, ease: "power2.inOut" }, "-=3");

            wafers.forEach((wafer, i) => {
                const rackDistance = (i - numWafers / 2) * 1.5;
                tl3d.to(wafer.position, { y: rackDistance, duration: 3, ease: "power2.inOut" }, "-=3");
            });

            tl3d.to(waferGroup.rotation, { y: Math.PI, duration: 3, ease: "power1.inOut" }, "+=0.2")
                .to(waferGroup.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 3, ease: "power1.inOut" }, "-=3")
                .to(waferGroup.rotation, { x: 0, y: 0, z: 0, duration: 3, ease: "power2.inOut" }, "+=0.2")
                .to(waferGroup.position, { z: -5, duration: 3, ease: "power2.inOut" }, "-=3");

            const sectionTriggers = [
                { id: '#sec-hero', phase: 'AWAITING SEQUENCE', navId: 'nav-home' },
                { id: '#sec-problem', phase: 'ANALYZING BULK CRYSTAL', navId: 'nav-products' },
                { id: '#sec-tech', phase: 'ION-IMPLANTATION ACTIVE', navId: 'nav-tech' },
                { id: '#sec-yield', phase: 'EXFOLIATION COMPLETE : 10X MULTIPLIER', navId: 'nav-tech' },
                { id: '#sec-apps', phase: 'DEPLOYING TO FOUNDRY', navId: 'nav-apps' },
                { id: '#sec-partners', phase: 'INTEGRATION PROTOCOL INITIATED', navId: 'nav-partners' },
                { id: '#sec-team', phase: 'ACCESSING LEADERSHIP NODE', navId: 'nav-investors' },
                { id: '#sec-contact', phase: 'AWAITING USER INPUT', navId: 'nav-contact' }
            ];

            sectionTriggers.forEach(({ id, phase, navId }) => {
                ScrollTrigger.create({
                    trigger: id,
                    start: 'top 55%',
                    end: 'bottom 45%',
                    onEnter: () => {
                        sysPhase.innerText = phase;
                        setActiveNav(navId);
                    },
                    onEnterBack: () => {
                        sysPhase.innerText = phase;
                        setActiveNav(navId);
                    }
                });
            });
        });

        // ========================================================
        // 3. NAVIGATION HANDLERS
        // ========================================================
        
        const navMap = {
            'nav-home': 0.0,
            'nav-products': 0.12,
            'nav-tech': 0.35,
            'nav-apps': 0.58,
            'nav-partners': 0.74,
            'nav-investors': 0.85,
            'nav-contact': 0.98
        };

        const navSectionMap = {
            'nav-home': '#sec-hero',
            'nav-products': '#sec-problem',
            'nav-tech': '#sec-tech',
            'nav-apps': '#sec-apps',
            'nav-partners': '#sec-partners',
            'nav-investors': '#sec-team',
            'nav-contact': '#sec-contact'
        };

        function scrollToNavTarget(navId) {
            if (isMobileFlow()) {
                if (navId === 'nav-home') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                }
                const targetSelector = navSectionMap[navId];
                const targetEl = targetSelector ? document.querySelector(targetSelector) : null;
                if (targetEl) {
                    const navEl = document.querySelector('nav');
                    const navHeight = navEl ? navEl.offsetHeight : 60;
                    const targetTop = targetEl.getBoundingClientRect().top + window.scrollY - navHeight;
                    window.scrollTo({
                        top: Math.max(0, targetTop),
                        behavior: 'smooth'
                    });
                }
                return;
            }

            const progress = navMap[navId];
            if (progress !== undefined) {
                const totalScroll = document.body.scrollHeight - window.innerHeight;
                window.scrollTo({
                    top: progress * totalScroll,
                    behavior: 'smooth'
                });
            }
        }

        function handleNavClick(e) {
            e.preventDefault();
            scrollToNavTarget(e.currentTarget.id);
            // Close hamburger menu on nav click (mobile)
            closeHamburger();
        }

        document.getElementById('nav-brand').addEventListener('click', (e) => {
            e.preventDefault();
            scrollToNavTarget('nav-home');
            closeHamburger();
        });

        Object.keys(navMap).forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', handleNavClick);
        });

        // ========================================================
        // 4. HAMBURGER MENU HANDLER
        // ========================================================
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const navLinksEl = document.getElementById('nav-links');

        function closeHamburger() {
            if (hamburgerBtn && navLinksEl) {
                hamburgerBtn.classList.remove('active');
                navLinksEl.classList.remove('open');
            }
        }

        if (hamburgerBtn && navLinksEl) {
            hamburgerBtn.addEventListener('click', () => {
                hamburgerBtn.classList.toggle('active');
                navLinksEl.classList.toggle('open');
            });

            // Close menu when scrolling (GSAP scroll)
            window.addEventListener('scroll', () => {
                if (navLinksEl.classList.contains('open')) {
                    closeHamburger();
                }
            }, { passive: true });
        }

        // ========================================================
        // 5. PARTNER CTA: TECHNICAL DISCUSSION SCROLL & PREFILL
        // ========================================================
        const btnPartnerTech = document.getElementById('btn-partner-tech');
        if (btnPartnerTech) {
            btnPartnerTech.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Pre-fill "Preferred Next Step" dropdown to "Technical Discussion"
                const nextStepSelect = document.querySelector('#contact-form select[name="next_step"]');
                if (nextStepSelect) {
                    nextStepSelect.value = "Technical Discussion";
                    nextStepSelect.dispatchEvent(new Event('change'));
                }

                // Smoothly scroll to the Contact section
                scrollToNavTarget('nav-contact');
                
                closeHamburger();
            });
        }

        // ========================================================
        // 6. CONTACT FORM HANDLER WITH ANIMATED BUTTON FEEDBACK
        // ========================================================
        const contactForm = document.getElementById('contact-form');
        const formResult = document.getElementById('form-result');
        const submitBtn = document.getElementById('contact-submit-btn') || contactForm?.querySelector('button[type="submit"]');
        
        if (contactForm) {
            contactForm.addEventListener('submit', function(e) {
                e.preventDefault();
                
                const originalBtnContent = submitBtn ? submitBtn.innerHTML : 'Submit Inquiry';
                
                // 1. Animated sending state on button
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.classList.remove('btn-success', 'btn-error');
                    submitBtn.classList.add('btn-sending');
                    submitBtn.innerHTML = '<span class="btn-spinner"></span> SENDING INQUIRY...';
                }
                
                const formData = new FormData(contactForm);
                const object = Object.fromEntries(formData);
                const json = JSON.stringify(object);
                
                fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: json
                })
                .then(async (response) => {
                    let json = await response.json();
                    if (response.status == 200) {
                        // 2. Animated acknowledgment on button
                        if (submitBtn) {
                            submitBtn.classList.remove('btn-sending');
                            submitBtn.classList.add('btn-success');
                            submitBtn.innerHTML = '✓ INQUIRY RECEIVED';
                        }
                        contactForm.reset();
                        
                        setTimeout(() => {
                            if (submitBtn) {
                                submitBtn.classList.remove('btn-success');
                                submitBtn.disabled = false;
                                submitBtn.innerHTML = originalBtnContent;
                            }
                        }, 4000);
                    } else {
                        if (submitBtn) {
                            submitBtn.classList.remove('btn-sending');
                            submitBtn.classList.add('btn-error');
                            submitBtn.innerHTML = '✕ TRANSMISSION ERROR';
                        }
                        if (formResult) {
                            formResult.style.display = 'block';
                            formResult.className = 'form-result error';
                            formResult.innerText = json.message || 'Something went wrong!';
                        }
                        setTimeout(() => {
                            if (submitBtn) {
                                submitBtn.classList.remove('btn-error');
                                submitBtn.disabled = false;
                                submitBtn.innerHTML = originalBtnContent;
                            }
                            if (formResult) formResult.style.display = 'none';
                        }, 4000);
                    }
                })
                .catch(error => {
                    if (submitBtn) {
                        submitBtn.classList.remove('btn-sending');
                        submitBtn.classList.add('btn-error');
                        submitBtn.innerHTML = '✕ NETWORK ERROR';
                    }
                    if (formResult) {
                        formResult.style.display = 'block';
                        formResult.className = 'form-result error';
                        formResult.innerText = 'Network error. Please try again later.';
                    }
                    setTimeout(() => {
                        if (submitBtn) {
                            submitBtn.classList.remove('btn-error');
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = originalBtnContent;
                        }
                        if (formResult) formResult.style.display = 'none';
                    }, 4000);
                });
            });
        }
