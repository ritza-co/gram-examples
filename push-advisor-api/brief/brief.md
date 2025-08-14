# Brief: Gram OAuth example and .mcp.json

* Writer: Abdul
* Customer: Speakeasy

Speakeasy has released a new feature that means 

> A user can now attach their own compliant OAuth server manifest, in case they don't want to use Gram's own OAuth proxy

> This allows users to have a unified auth layer across home grown and Gram managed MCP servers.

We should update the OAuth page with docs and a demonstration on how this works and how people can use it. We probably have to figure it out ourselves first. Here's the context Sagar provided:

![](https://drafts.cc.ritza.co/uploads/upload_7bd9fce82df0f57c8f5e14208b14996e.png)


![](https://drafts.cc.ritza.co/uploads/upload_b109e7b3aeee74dfa69e1a60e73a5a4f.png)

![](https://drafts.cc.ritza.co/uploads/upload_a93212aa8ddc72249c6852eb0e1f5b25.png)

We have fusionauth.ritza.io set up if its useful for using as a demo OAuth server.


## Steps 

* Try to get a Gram server + a home-grown MCP server working together behind a custom OAuth server
* Write a guide on how to configure a Gram-hosted server to work behind custom OAuth
* Show a demonstration of both working together
* Either add it to https://docs.getgram.ai/host-mcp/adding-oauth or a new page below that if it's long.


