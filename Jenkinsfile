// Jenkinsfile: test -> build -> smoke test -> push to Docker Hub -> (optional) deploy
//
// Jenkins requirements
//   Agent   : Linux with Docker (and buildx for multi-arch)
//   Plugins : Pipeline, Docker Pipeline, Credentials Binding, SSH Agent (deploy only)
//   Creds   : 'dockerhub-credentials' = Username with password (use a Docker Hub access token)
//             'deploy-ssh-key'        = SSH private key (only if DEPLOY is used)
//   Multi-arch (one-time, on the agent):
//     docker run --privileged --rm tonistiigi/binfmt --install all
//
// Job type: Multibranch Pipeline (branches + tags). Enable "Discover tags".
//   main branch -> pushes :<branch>-<sha> and :latest
//   tag v1.2.3  -> pushes :1.2.3 and :latest
//   other branches -> test + build + smoke only (no push)

pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timeout(time: 45, unit: 'MINUTES')
  }

  parameters {
    booleanParam(name: 'PUSH_IMAGE', defaultValue: true,
                 description: 'Push to Docker Hub on main or version tags')
    booleanParam(name: 'MULTI_ARCH', defaultValue: true,
                 description: 'Build and push linux/amd64 + linux/arm64')
    booleanParam(name: 'DEPLOY', defaultValue: false,
                 description: 'Deploy the pushed image over SSH with docker compose')
    string(name: 'DEPLOY_HOST', defaultValue: '', description: 'Deploy target host')
    string(name: 'DEPLOY_USER', defaultValue: 'deploy', description: 'SSH user')
    string(name: 'DEPLOY_DIR', defaultValue: '/opt/mic-profiler',
           description: 'Directory on the host containing docker-compose.yml and .env')
  }

  environment {
    DOCKERHUB_REPO  = 'OWNER/mic-profiler'      // <- your Docker Hub namespace/repo
    DOCKERHUB_CREDS = 'dockerhub-credentials'
  }

  stages {

    stage('Version') {
      steps {
        script {
          def branch = env.BRANCH_NAME ?: (env.GIT_BRANCH ?: 'local').replaceFirst('^origin/', '')
          def sha    = (env.GIT_COMMIT ?: 'dev').take(7)
          def tag    = env.TAG_NAME ?: ''
          def v      = tag ? tag.replaceFirst('^v', '') : "${branch}-${sha}"
          env.IMAGE_VERSION = v.replaceAll('[^A-Za-z0-9_.-]', '-')
          env.PUSH_LATEST   = (tag || branch == 'main') ? 'true' : 'false'
          env.SHOULD_PUSH   = (params.PUSH_IMAGE && (tag || branch == 'main')) ? 'true' : 'false'
          echo "version=${env.IMAGE_VERSION} latest=${env.PUSH_LATEST} push=${env.SHOULD_PUSH}"
        }
      }
    }

    stage('Backend: lint + tests') {
      agent {
        docker {
          image 'python:3.12-slim'
          args '-e HOME=/tmp'
          reuseNode true
        }
      }
      steps {
        sh '''
          python -m venv /tmp/venv
          /tmp/venv/bin/pip install --quiet -r backend/requirements-dev.txt
          cd backend
          /tmp/venv/bin/ruff check .
          /tmp/venv/bin/pytest -q --junitxml=pytest-report.xml
        '''
      }
      post {
        always { junit allowEmptyResults: true, testResults: 'backend/pytest-report.xml' }
      }
    }

    stage('Frontend: lint + tests + build') {
      when { expression { fileExists('web/package.json') } }
      agent {
        docker {
          image 'node:22-alpine'
          args '-e HOME=/tmp'
          reuseNode true
        }
      }
      steps {
        sh '''
          cd web
          npm ci
          npm run lint --if-present
          CI=true npm test --if-present
          npm run build
        '''
      }
    }

    stage('Build image') {
      steps {
        sh '''
          docker build -f docker/Dockerfile \
            -t "$DOCKERHUB_REPO:$IMAGE_VERSION" \
            -t mic-profiler:ci .
        '''
      }
    }

    stage('Smoke test image') {
      steps {
        sh 'scripts/smoke-test.sh mic-profiler:ci'
      }
    }

    stage('Push to Docker Hub') {
      when { expression { env.SHOULD_PUSH == 'true' } }
      steps {
        withCredentials([usernamePassword(credentialsId: env.DOCKERHUB_CREDS,
                                          usernameVariable: 'DH_USER',
                                          passwordVariable: 'DH_PASS')]) {
          sh '''
            echo "$DH_PASS" | docker login -u "$DH_USER" --password-stdin

            if [ "$MULTI_ARCH" = "true" ]; then
              # Multi-arch: build and push in one step (rebuilds using the layer cache)
              TAGS="-t $DOCKERHUB_REPO:$IMAGE_VERSION"
              if [ "$PUSH_LATEST" = "true" ]; then TAGS="$TAGS -t $DOCKERHUB_REPO:latest"; fi
              docker buildx inspect mp-builder >/dev/null 2>&1 || \
                docker buildx create --name mp-builder --driver docker-container
              docker buildx build --builder mp-builder \
                --platform linux/amd64,linux/arm64 \
                -f docker/Dockerfile $TAGS --push .
            else
              # Single-arch: push the image that was already smoke-tested
              docker push "$DOCKERHUB_REPO:$IMAGE_VERSION"
              if [ "$PUSH_LATEST" = "true" ]; then
                docker tag "$DOCKERHUB_REPO:$IMAGE_VERSION" "$DOCKERHUB_REPO:latest"
                docker push "$DOCKERHUB_REPO:latest"
              fi
            fi
          '''
        }
      }
    }

    stage('Deploy') {
      when {
        expression { params.DEPLOY && params.DEPLOY_HOST?.trim() && env.SHOULD_PUSH == 'true' }
      }
      steps {
        sshagent(credentials: ['deploy-ssh-key']) {
          sh '''
            # Pull the new tag and recreate the container; the data volume is kept
            ssh -o StrictHostKeyChecking=accept-new "$DEPLOY_USER@$DEPLOY_HOST" \
              "cd '$DEPLOY_DIR' && \
               IMAGE='$DOCKERHUB_REPO' TAG='$IMAGE_VERSION' docker compose pull && \
               IMAGE='$DOCKERHUB_REPO' TAG='$IMAGE_VERSION' docker compose up -d && \
               docker image prune -f"
          '''
        }
      }
    }
  }

  post {
    always {
      sh 'docker logout || true'
    }
    success { echo "Pipeline OK: ${env.DOCKERHUB_REPO}:${env.IMAGE_VERSION}" }
    failure { echo 'Pipeline failed: check the stage logs above' }
  }
}
