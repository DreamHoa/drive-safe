from ed import W
w=W()
w.rep("this.scene.fog = new THREE.FogExp2(0xffffff, 0.001);","this.scene.fog = new THREE.FogExp2(0xffffff, 0.001); this.scene.userData.fx = this.fx; /* props.js reads the wet-road reflection from here */")
w.save()
