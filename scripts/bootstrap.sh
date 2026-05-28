#!/usr/bin/env bash
# ==============================================================================
# EngageFlow CX Platform Bootstrapper (Unix/macOS/Linux)
# ==============================================================================
set -euo pipefail

# Text colors for beautiful output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}======================================================================${NC}"
echo -e "${BLUE}        EngageFlow CX Platform Local Workspace Bootstrapper            ${NC}"
echo -e "${BLUE}======================================================================${NC}"

# Helper to check if a command exists
check_command() {
    local cmd=$1
    local name=$2
    local required=$3
    
    if command -v "$cmd" &> /dev/null; then
        echo -e "  [${GREEN}✓${NC}] $name is installed: $(${cmd} --version | head -n 1)"
        return 0
    else
        if [ "$required" = true ]; then
            echo -e "  [${RED}✗${NC}] $name is ${RED}REQUIRED${NC} but was not found."
            return 1
        else
            echo -e "  [${YELLOW}!${NC}] $name is optional but recommended."
            return 0
        fi
    fi
}

echo -e "\n${BLUE}[1/4] Verifying local development tools...${NC}"
FAILED=false

check_command "docker" "Docker CLI" true || FAILED=true
check_command "docker-compose" "Docker Compose CLI" true || FAILED=true
check_command "java" "Java Development Kit (21+)" true || FAILED=true
check_command "mvn" "Apache Maven Build Tool" true || FAILED=true
check_command "node" "Node.js (for web apps)" false || true

if [ "$FAILED" = true ]; then
    echo -e "\n${RED}Error: One or more required tools are missing. Please install them and try again.${NC}"
    exit 1
fi

echo -e "\n${BLUE}[2/4] Setting up local configuration variables...${NC}"
if [ ! -f .env ]; then
    echo -e "  Creating local ${GREEN}.env${NC} file from template..."
    cp .env.example .env
    echo -e "  [${GREEN}✓${NC}] .env file generated successfully."
else
    echo -e "  [${GREEN}✓${NC}] .env file already exists. Skipping creation to preserve custom edits."
fi

echo -e "\n${BLUE}[3/4] Compiling Java Services (Maven Packaging)...${NC}"
echo -e "${YELLOW}Running Maven compilation to generate executable JAR artifacts. This prevents Docker volume/copy errors during startup.${NC}"

if mvn clean package -DskipTests; then
    echo -e "  [${GREEN}✓${NC}] Maven packaging completed successfully."
else
    echo -e "\n${RED}Error: Maven compilation failed. Please check the logs above.${NC}"
    exit 1
fi

echo -e "\n${BLUE}[4/4] Workspace Bootstrap Complete!${NC}"
echo -e "======================================================================"
echo -e "Ready to start the platform! Run one of the following:"
echo -e "  - ${GREEN}make infra${NC}  : Starts only datastores and observability (Recommended: run services locally in your IDE)"
echo -e "  - ${GREEN}make up${NC}     : Starts everything in fully containerized Docker Compose"
echo -e "  - ${GREEN}make info${NC}   : Inspect URLs, ports, and console access details"
echo -e "======================================================================"
