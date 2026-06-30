include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloudflare-dns"
}

locals {
  env    = read_terragrunt_config(find_in_parent_folders("env.hcl"))
  domain = local.env.locals.domain
  vm_ip  = local.env.locals.vm_ip

  # Internal tooling stack: PROXIED (orange-cloud) A records to the kamal-proxy VM so
  # Cloudflare Access can gate logs/monitor/uptime; the public status page is proxied too
  # (no Access policy). SINGLE-LEVEL hostnames on the runsheet.events apex (deliberately NOT
  # under dev.runsheet.events) so free Universal SSL covers them — no ACM/Total TLS needed.
  # Gated on vm_ip, so an unset (prd) IP creates nothing.
  tool_records = local.vm_ip == "" ? {} : {
    tools_logs    = { name = "logs-dev.runsheet.events", type = "A", content = local.vm_ip, proxied = true }
    tools_monitor = { name = "monitor-dev.runsheet.events", type = "A", content = local.vm_ip, proxied = true }
    tools_uptime  = { name = "uptime-dev.runsheet.events", type = "A", content = local.vm_ip, proxied = true }
    tools_status  = { name = "status-dev.runsheet.events", type = "A", content = local.vm_ip, proxied = true }
  }
}

# The Pages projects provide the *.pages.dev CNAME targets. mock_outputs let validate/plan
# run before the Pages stacks are applied; `terragrunt run --all -- apply` orders DNS last.
dependency "web" {
  config_path = "../cloudflare-pages-web"

  mock_outputs = {
    subdomain = "web-mock.pages.dev"
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

dependency "dashboard" {
  config_path = "../cloudflare-pages-dashboard"

  mock_outputs = {
    subdomain = "dashboard-mock.pages.dev"
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

dependency "external" {
  config_path = "../cloudflare-pages-external"

  mock_outputs = {
    subdomain = "external-mock.pages.dev"
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

inputs = {
  zone_id             = local.env.locals.cloudflare_zone_id
  domain              = local.domain
  # dev shares the runsheet.events zone (9a07) with prd. A Cloudflare zone has ONE
  # http_request_dynamic_redirect entrypoint ruleset (prd's cloudflare-dns owns it); a second
  # from dev would clobber it. So dev skips the redirect — www.dev.<domain> serves web-dev directly.
  enable_www_redirect = false

  records = merge({
    # Marketing on the apex — the acquisition surface.
    apex = {
      name    = local.domain
      content = dependency.web.outputs.subdomain
      proxied = true
    }
    # Authenticated dashboard on app.<domain>.
    app = {
      name    = "app.${local.domain}"
      content = dependency.dashboard.outputs.subdomain
      proxied = true
    }
    # Attendee-facing external app on external.<domain>.
    external = {
      name    = "external.${local.domain}"
      content = dependency.external.outputs.subdomain
      proxied = true
    }
    # www points at the marketing project; the ruleset 301s it to the apex.
    www = {
      name    = "www.${local.domain}"
      content = dependency.web.outputs.subdomain
      proxied = true
    }
    # NOTE: api.<domain> is intentionally NOT managed here — it is a DNS-only (grey-cloud)
    # A record to the VM's Elastic IP (kamal-proxy terminates TLS), managed outside this stack.
    # A proxied record would break Let's Encrypt HTTP-01 and cut SSE at Cloudflare's proxy timeout.
  }, local.tool_records)
}
